'use strict';

const { spawn: nodeSpawn, execFile: nodeExecFile } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const {
  MAX_ACTION_TEXT,
  MAX_SEQUENCE_DURATION_MS,
  MAX_COMMAND_TIMEOUT_MS,
  isRecord,
  displayBrightnessDirection,
  parseKeyCombo,
  parseShortcutToVK,
  boundedDelay,
  createKeyOperation,
  estimateOperationDuration,
  parseSequenceSteps,
} = require('./keyComboParser.cjs');
const {
  BRIGHTNESS_WMI_SCRIPT,
  buildUnicodeInputs,
  createWindowsInputAdapter,
  splitGraphemeClusters,
} = require('./windowsInputAdapter.cjs');
const {
  SAFE_SHELL_COMMANDS,
  parseCommandLine,
  resolveCommandInvocation,
  resolveApplicationPath,
  resolveApplicationShortcutPath,
  validateUrl,
} = require('./commandResolver.cjs');

function normalizePayload(payload) {
  if (!isRecord(payload)) return { ok: false, error: 'Invalid payload: expected an object' };
  try {
    if (isRecord(payload.execution)) {
      const definition = payload.execution;
      if (definition.kind === 'shortcut') {
        payload = { ...payload, type: 'Shortcut', value: definition.value };
      } else if (definition.kind === 'sequence') {
        payload = { ...payload, type: 'Sequence', steps: definition.steps };
      } else if (definition.kind === 'smart') {
        payload = {
          ...payload,
          type: definition.actionType || definition.type,
          value: definition.value,
          requiresConsent: definition.requiresConsent === true,
          applicationShortcutPath: definition.applicationShortcutPath,
          arguments: definition.arguments,
          workingDirectory: definition.workingDirectory,
        };
      }
    }

    const type = String(payload.type || payload.actionType || 'Shortcut').trim();
    const value = typeof payload.value === 'string'
      ? payload.value
      : typeof payload.binding === 'string'
        ? payload.binding
        : typeof payload.keys === 'string'
          ? payload.keys
          : '';

    if (['Shortcut', 'Key', 'Basic input'].includes(type)) {
      const brightnessDirection = displayBrightnessDirection(value);
      if (brightnessDirection) {
        return {
          ok: true,
          operations: [{ kind: 'brightness', direction: brightnessDirection, delayAfterMs: 0 }],
        };
      }
      const parsed = parseKeyCombo(value);
      if (!parsed.ok) return parsed;
      return { ok: true, operations: [createKeyOperation(parsed.keys)] };
    }

    if (type === 'Sequence' || type === 'BasicAction') return parseSequenceSteps(payload.steps);

    if (type === 'Text') {
      if (!value.length) return { ok: false, error: 'Text action is empty' };
      if (value.length > MAX_ACTION_TEXT) return { ok: false, error: `Text action exceeds ${MAX_ACTION_TEXT} characters` };
      const operations = [{
        kind: 'text',
        text: value,
        interKeyDelayMs: boundedDelay(payload.interKeyDelayMs, 'Text delay'),
        delayAfterMs: boundedDelay(payload.delayAfterMs, 'Text delay'),
      }];
      if (payload.appendEnter === true) {
        const enter = parseKeyCombo('Enter');
        operations.push(createKeyOperation(enter.keys));
      }
      if (estimateOperationDuration(operations) > MAX_SEQUENCE_DURATION_MS) {
        return { ok: false, error: `A text action cannot exceed ${MAX_SEQUENCE_DURATION_MS} milliseconds` };
      }
      return { ok: true, operations };
    }

    if (type === 'Web') {
      try { return { ok: true, smartAction: { type, value: validateUrl(value) } }; }
      catch (error) { return { ok: false, error: error instanceof Error ? error.message : String(error) }; }
    }

    if (type === 'App') {
      let applicationShortcutPath;
      if (payload.applicationShortcutPath !== undefined) {
        if (
          typeof payload.applicationShortcutPath !== 'string' ||
          !payload.applicationShortcutPath.trim() ||
          payload.applicationShortcutPath.length > 2048
        ) {
          return { ok: false, error: 'Application shortcut path is invalid' };
        }
        applicationShortcutPath = payload.applicationShortcutPath.trim();
      }
      return {
        ok: true,
        smartAction: {
          type,
          value,
          ...(applicationShortcutPath ? { applicationShortcutPath } : {}),
        },
      };
    }

    if (type === 'Cmd') {
      if (!value.trim()) return { ok: false, error: 'Empty command' };
      return {
        ok: true,
        smartAction: { type, value, requiresConsent: payload.requiresConsent === true },
      };
    }

    return { ok: false, error: `Unsupported desktop action type: ${type}` };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

function createDesktopActionExecutor({
  platform = process.platform,
  inputAdapter = null,
  spawnProcess = nodeSpawn,
  execFile = nodeExecFile,
  openExternal = null,
  openApplicationShortcut = null,
  fsModule = fs,
  env = process.env,
} = {}) {
  const input = inputAdapter || createWindowsInputAdapter({ platform, spawnProcess });
  let simulationEnabled = false;
  let generation = 0;
  let closed = false;
  const activeCommands = new Set();

  const requireCurrentSimulation = (startedGeneration, hardwareTrigger = false) => {
    if (closed) throw new Error('The desktop action executor is closed');
    if (startedGeneration !== generation || (!hardwareTrigger && !simulationEnabled)) {
      throw new Error('Simulation is disabled; no desktop action was executed');
    }
  };

  const runExecutable = (command, args, options = {}) => new Promise((resolve) => {
    let child;
    let settled = false;
    const timeoutMs = Math.min(Math.max(Number(options.timeoutMs) || 10_000, 1000), MAX_COMMAND_TIMEOUT_MS);
    const finish = (result) => {
      if (settled) return;
      settled = true;
      if (child) activeCommands.delete(child);
      resolve(result);
    };
    try {
      child = execFile(command, args, {
        shell: false,
        windowsHide: true,
        timeout: timeoutMs,
        cwd: options.cwd,
        maxBuffer: 256 * 1024,
      }, (error, stdout, stderr) => {
        if (error) {
          finish({ success: false, error: String(error.message || error) });
          return;
        }
        finish({
          success: true,
          message: String(stdout || '').trim() || String(stderr || '').trim() || 'Command completed',
        });
      });
      if (child && typeof child.kill === 'function') activeCommands.add(child);
    } catch (error) {
      finish({ success: false, error: String(error.message || error) });
    }
  });

  const launchExecutable = (filePath, args = [], cwd) => new Promise((resolve) => {
    let processHandle;
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(result);
    };
    const timer = setTimeout(() => {
      try { processHandle?.unref?.(); } catch {}
      finish({ success: true, message: `Started ${path.basename(filePath)}` });
    }, 1500);
    try {
      processHandle = spawnProcess(filePath, args, {
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
        cwd: cwd || path.dirname(filePath),
        shell: false,
      });
    } catch (error) {
      finish({ success: false, error: String(error.message || error) });
      return;
    }
    processHandle.once('error', (error) => {
      finish({ success: false, error: String(error.message || error) });
    });
    processHandle.once('spawn', () => {
      try { processHandle.unref?.(); } catch {}
      finish({ success: true, message: `Started ${path.basename(filePath)}` });
    });
  });

  const openUrl = async (url, startedGeneration, hardwareTrigger = false) => {
    const safeUrl = validateUrl(url);
    requireCurrentSimulation(startedGeneration, hardwareTrigger);
    try {
      if (typeof openExternal === 'function') {
        await openExternal(safeUrl);
      } else if (platform === 'win32') {
        const result = await runExecutable('rundll32.exe', ['url.dll,FileProtocolHandler', safeUrl]);
        if (!result.success) return result;
      } else if (platform === 'darwin') {
        const result = await runExecutable('open', [safeUrl]);
        if (!result.success) return result;
      } else {
        const result = await runExecutable('xdg-open', [safeUrl]);
        if (!result.success) return result;
      }
      requireCurrentSimulation(startedGeneration, hardwareTrigger);
      return { success: true, message: `Opened ${safeUrl}` };
    } catch (error) {
      return { success: false, error: String(error.message || error) };
    }
  };

  const execute = async (payload, options = {}) => {
    const hardwareTrigger = Boolean(options?.hardwareTrigger === true || payload?.hardwareTrigger === true);
    if ((!simulationEnabled && !hardwareTrigger) || closed) {
      return { success: false, error: 'Simulation is disabled; no desktop action was executed' };
    }
    const startedGeneration = generation;
    const normalized = normalizePayload(payload);
    if (!normalized.ok) return { success: false, error: normalized.error };

    if (normalized.smartAction?.type === 'Web') {
      return openUrl(normalized.smartAction.value, startedGeneration, hardwareTrigger);
    }

    if (normalized.smartAction?.type === 'App') {
      try {
        requireCurrentSimulation(startedGeneration, hardwareTrigger);
        if (normalized.smartAction.applicationShortcutPath) {
          const shortcutPath = resolveApplicationShortcutPath(
            normalized.smartAction.applicationShortcutPath,
            { platform, fsModule },
          );
          if (typeof openApplicationShortcut !== 'function') {
            return { success: false, error: 'Installed application shortcuts cannot be opened in this desktop environment' };
          }
          const result = await openApplicationShortcut(shortcutPath);
          requireCurrentSimulation(startedGeneration, hardwareTrigger);
          return result && typeof result.success === 'boolean'
            ? result
            : { success: false, error: 'The installed application shortcut could not be opened' };
        }
        const executable = resolveApplicationPath(normalized.smartAction.value, { platform, env, fsModule });
        const args = Array.isArray(payload.arguments)
          ? payload.arguments.filter((argument) => typeof argument === 'string' && argument.length <= 2048)
          : [];
        if (args.length > 32) return { success: false, error: 'An application action cannot contain more than 32 arguments' };
        const workingDirectory = typeof payload.workingDirectory === 'string' && payload.workingDirectory.trim()
          ? payload.workingDirectory.trim()
          : undefined;
        if (workingDirectory && !fsModule.existsSync(workingDirectory)) {
          return { success: false, error: `Working directory does not exist: ${workingDirectory}` };
        }
        return await launchExecutable(executable, args, workingDirectory);
      } catch (error) {
        return { success: false, error: String(error.message || error) };
      }
    }

    if (normalized.smartAction?.type === 'Cmd') {
      if (options.allowTerminal !== true) {
        return {
          success: false,
          error: 'Terminal commands are disabled in Settings. Enable them only for commands you trust.',
        };
      }
      if (normalized.smartAction.requiresConsent && options.commandConsent !== true) {
        return { success: false, error: 'This imported command needs your confirmation before it can run.' };
      }
      try {
        requireCurrentSimulation(startedGeneration, hardwareTrigger);
        const invocation = resolveCommandInvocation(normalized.smartAction.value, platform, {
          env: process.env,
          fsModule,
        });
        const cwd = typeof payload.workingDirectory === 'string' && payload.workingDirectory.trim()
          ? payload.workingDirectory.trim()
          : undefined;
        if (cwd && !fsModule.existsSync(cwd)) return { success: false, error: `Working directory does not exist: ${cwd}` };
        // `start <app>` resolves to a real executable and is launched without a
        // shell, exactly like an App Smart Action.
        const result = invocation.kind === 'launch'
          ? await launchExecutable(invocation.command, invocation.args, cwd)
          : await runExecutable(invocation.command, invocation.args, {
            cwd,
            timeoutMs: boundedDelay(payload.timeoutMs, 'Command timeout') || 10_000,
          });
        requireCurrentSimulation(startedGeneration, hardwareTrigger);
        return result;
      } catch (error) {
        return { success: false, error: String(error.message || error) };
      }
    }

    try {
      if (platform !== 'win32') {
        return { success: false, error: 'Windows desktop input is only available on Windows' };
      }
      requireCurrentSimulation(startedGeneration, hardwareTrigger);
      await input.sendOperations(normalized.operations);
      requireCurrentSimulation(startedGeneration, hardwareTrigger);
      return { success: true, message: 'Desktop input sent' };
    } catch (error) {
      return { success: false, error: String(error.message || error) };
    }
  };

  const setSimulationEnabled = async (enabled) => {
    const requested = enabled === true;
    if (requested) {
      if (closed) return { success: false, enabled: false, error: 'The desktop action executor is closed' };
      if (platform !== 'win32') {
        return { success: false, enabled: false, error: 'Desktop Simulation is available only in the Windows desktop app' };
      }
      simulationEnabled = true;
      generation += 1;
      // Warm the input worker in the background so the first physical press is
      // not delayed by PowerShell startup. Failures stay non-fatal: the normal
      // execute path surfaces them when an action actually runs.
      void Promise.resolve(input.prewarm?.()).catch(() => undefined);
      return { success: true, enabled: true };
    }

    simulationEnabled = false;
    generation += 1;
    for (const child of activeCommands) {
      try { child.kill(); } catch {}
    }
    activeCommands.clear();
    try {
      const released = await input.cancelAll?.();
      return released?.success === false
        ? { success: false, enabled: false, error: 'Simulation is off, but Windows did not confirm that held keys were released' }
        : { success: true, enabled: false };
    } catch (error) {
      return {
        success: false,
        enabled: false,
        error: `Simulation is off, but held-key release failed: ${String(error.message || error)}`,
      };
    }
  };

  const close = async () => {
    simulationEnabled = false;
    generation += 1;
    closed = true;
    for (const child of activeCommands) {
      try { child.kill(); } catch {}
    }
    activeCommands.clear();
    try { await input.close?.(); } catch {}
  };

  return { execute, setSimulationEnabled, close };
}

const defaultExecutor = createDesktopActionExecutor();

function executeNativeAction(payload, options = {}) {
  return defaultExecutor.execute(payload, options);
}

function setNativeSimulationEnabled(enabled) {
  return defaultExecutor.setSimulationEnabled(enabled);
}

function closeNativeActionExecutor() {
  return defaultExecutor.close();
}

module.exports = {
  createDesktopActionExecutor,
  createWindowsInputAdapter,
  executeNativeAction,
  setNativeSimulationEnabled,
  closeNativeActionExecutor,
  parseCommandLine,
  resolveCommandInvocation,
  SAFE_SHELL_COMMANDS,
  parseKeyCombo,
  parseShortcutToVK,
  parseSequenceSteps,
  normalizePayload,
  resolveApplicationPath,
  resolveApplicationShortcutPath,
  validateUrl,
  BRIGHTNESS_WMI_SCRIPT,
  buildUnicodeInputs,
  splitGraphemeClusters,
  MAX_SEQUENCE_DURATION_MS,
};

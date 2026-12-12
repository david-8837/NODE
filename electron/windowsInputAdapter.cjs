'use strict';

const { spawn: nodeSpawn } = require('node:child_process');
const {
  estimateOperationDuration,
  MAX_SEQUENCE_DURATION_MS,
} = require('./keyComboParser.cjs');

const INPUT_KEYBOARD = 1;
const KEYEVENTF_EXTENDEDKEY = 0x0001;
const KEYEVENTF_KEYUP = 0x0002;
const KEYEVENTF_UNICODE = 0x0004;

const nativeBindingsCache = new WeakMap();

const BRIGHTNESS_WMI_SCRIPT = String.raw`
$ErrorActionPreference = 'Stop'
$direction = $env:NODE_BRIGHTNESS_DIR
if ($direction -ne 'up' -and $direction -ne 'down') {
  throw 'Unsupported display brightness direction'
}
$monitors = @(Get-CimInstance -Namespace 'root/WMI' -ClassName 'WmiMonitorBrightness' -ErrorAction Stop)
$methods = @(Get-CimInstance -Namespace 'root/WMI' -ClassName 'WmiMonitorBrightnessMethods' -ErrorAction Stop)
$controllableDisplays = 0
$step = 10
foreach ($method in $methods) {
  $monitor = $monitors | Where-Object { [string]$_.InstanceName -eq [string]$method.InstanceName } | Select-Object -First 1
  if ($null -eq $monitor -or $null -eq $monitor.CurrentBrightness) { continue }
  $controllableDisplays += 1
  $current = [Math]::Max(0, [Math]::Min(100, [int]$monitor.CurrentBrightness))
  if ($direction -eq 'up') {
    $target = [Math]::Min(100, $current + $step)
  } else {
    $target = [Math]::Max(0, $current - $step)
  }
  if ($target -eq $current) { continue }
  $result = Invoke-CimMethod -InputObject $method -MethodName 'WmiSetBrightness' -Arguments @{
    Timeout = [uint32]1
    Brightness = [byte]$target
  } -ErrorAction Stop
  if ([int]$result.ReturnValue -ne 0) {
    throw "Windows rejected the display brightness change (WMI code $($result.ReturnValue))"
  }
}
if ($controllableDisplays -eq 0) {
  throw 'No WMI brightness-controllable display is available on this PC'
}
`;

function getKoffiSendInputBindings(koffi) {
  if (!koffi || typeof koffi !== 'object') {
    throw new Error('koffi module is unavailable');
  }
  const cached = nativeBindingsCache.get(koffi);
  if (cached) return cached;

  const KEYBDINPUT = koffi.struct('NODE_KEYBDINPUT', {
    wVk: 'uint16',
    wScan: 'uint16',
    dwFlags: 'uint32',
    time: 'uint32',
    dwExtraInfo: 'uintptr',
  });
  const MOUSEINPUT = koffi.struct('NODE_MOUSEINPUT', {
    dx: 'int32',
    dy: 'int32',
    mouseData: 'uint32',
    dwFlags: 'uint32',
    time: 'uint32',
    dwExtraInfo: 'uintptr',
  });
  const HARDWAREINPUT = koffi.struct('NODE_HARDWAREINPUT', {
    uMsg: 'uint32',
    wParamL: 'uint16',
    wParamH: 'uint16',
  });
  const INPUTUNION = koffi.union('NODE_INPUTUNION', {
    mi: MOUSEINPUT,
    ki: KEYBDINPUT,
    hi: HARDWAREINPUT,
  });
  const INPUT = koffi.struct('NODE_INPUT', {
    type: 'uint32',
    u: INPUTUNION,
  });

  const user32 = koffi.load('user32.dll');
  const kernel32 = koffi.load('kernel32.dll');
  const SendInput = user32.func(
    'uint32 __stdcall SendInput(uint32 nInputs, NODE_INPUT *pInputs, int cbSize)'
  );
  const GetLastError = kernel32.func('uint32 __stdcall GetLastError()');
  const inputSize = koffi.sizeof(INPUT);

  const bindings = { SendInput, GetLastError, inputSize };
  nativeBindingsCache.set(koffi, bindings);
  return bindings;
}

function makeKeyboardInput(wVk, wScan, dwFlags) {
  return {
    type: INPUT_KEYBOARD,
    u: {
      ki: {
        wVk,
        wScan,
        dwFlags,
        time: 0,
        dwExtraInfo: 0,
      },
    },
  };
}

function splitGraphemeClusters(text) {
  if (!text) return [];
  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    return Array.from(segmenter.segment(text), (part) => part.segment);
  }
  return Array.from(text);
}

function buildUnicodeInputs(text) {
  const inputs = [];
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code === 0x0d /* \r */) {
      if (i + 1 < text.length && text.charCodeAt(i + 1) === 0x0a /* \n */) {
        i += 1;
      }
      inputs.push(makeKeyboardInput(0x0d, 0, 0));
      inputs.push(makeKeyboardInput(0x0d, 0, KEYEVENTF_KEYUP));
      continue;
    }
    if (code === 0x0a /* \n */) {
      inputs.push(makeKeyboardInput(0x0d, 0, 0));
      inputs.push(makeKeyboardInput(0x0d, 0, KEYEVENTF_KEYUP));
      continue;
    }
    if (code === 0x09 /* \t */) {
      inputs.push(makeKeyboardInput(0x09, 0, 0));
      inputs.push(makeKeyboardInput(0x09, 0, KEYEVENTF_KEYUP));
      continue;
    }

    inputs.push(makeKeyboardInput(0, code, KEYEVENTF_UNICODE));
    inputs.push(makeKeyboardInput(0, code, KEYEVENTF_UNICODE | KEYEVENTF_KEYUP));

    if (
      code >= 0xd800 &&
      code <= 0xdbff &&
      i + 1 < text.length &&
      text.charCodeAt(i + 1) >= 0xdc00 &&
      text.charCodeAt(i + 1) <= 0xdfff
    ) {
      i += 1;
      const low = text.charCodeAt(i);
      inputs.push(makeKeyboardInput(0, low, KEYEVENTF_UNICODE));
      inputs.push(makeKeyboardInput(0, low, KEYEVENTF_UNICODE | KEYEVENTF_KEYUP));
    }
  }
  return inputs;
}

function runDisplayBrightness(direction, spawnProcess = nodeSpawn, timeoutMs = 15_000) {
  if (direction !== 'up' && direction !== 'down') {
    return Promise.reject(new Error('Unsupported display brightness direction'));
  }
  return new Promise((resolve, reject) => {
    let settled = false;
    let stderr = '';
    const child = spawnProcess(
      'powershell.exe',
      ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', BRIGHTNESS_WMI_SCRIPT],
      {
        stdio: ['ignore', 'ignore', 'pipe'],
        windowsHide: true,
        env: { ...process.env, NODE_BRIGHTNESS_DIR: direction },
      }
    );

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      try { child.kill(); } catch {}
      reject(new Error('Windows display brightness command timed out'));
    }, timeoutMs);

    child.stderr?.on('data', (chunk) => {
      stderr += chunk.toString('utf8');
      if (stderr.length > 2000) stderr = stderr.slice(-2000);
    });

    child.once('error', (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(error);
    });

    child.once('exit', (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (code === 0) resolve({ success: true });
      else reject(new Error(stderr.trim() || `Display brightness failed (exit code ${code})`));
    });
  });
}

function createWindowsInputAdapter({
  platform = process.platform,
  loadKoffi = () => require('koffi'),
  spawnProcess = nodeSpawn,
  requestTimeoutMs = 30_000,
} = {}) {
  let nativeBindings = null;
  let inputQueue = Promise.resolve();
  let generation = 0;
  let closed = false;
  const heldKeys = new Map();

  const ensureNative = () => {
    if (closed) {
      throw new Error('The Windows input adapter is closed');
    }
    if (platform !== 'win32') {
      throw new Error('Windows desktop input is only available on Windows');
    }
    if (!nativeBindings) {
      nativeBindings = getKoffiSendInputBindings(loadKoffi());
    }
    return nativeBindings;
  };

  const sendKey = (virtualKey, keyUp, extended) => {
    const vk = Number(virtualKey);
    if (!Number.isInteger(vk) || vk < 1 || vk > 255) {
      throw new RangeError(`Invalid virtualKey: ${virtualKey}`);
    }
    const { SendInput, GetLastError, inputSize } = ensureNative();
    let flags = keyUp ? KEYEVENTF_KEYUP : 0;
    if (extended) flags |= KEYEVENTF_EXTENDEDKEY;
    const input = makeKeyboardInput(vk, 0, flags);
    const sent = SendInput(1, [input], inputSize);
    if (sent !== 1) {
      const code = GetLastError();
      throw new Error(
        `Windows SendInput rejected a keyboard event (Win32 error ${code}). The target may be elevated or the input desktop may be unavailable.`
      );
    }
  };

  const sendUnicodeText = (text) => {
    if (!text) return;
    const inputs = buildUnicodeInputs(text);
    if (inputs.length === 0) return;
    const { SendInput, GetLastError, inputSize } = ensureNative();
    const sent = SendInput(inputs.length, inputs, inputSize);
    if (sent !== inputs.length) {
      const code = GetLastError();
      throw new Error(
        `Windows SendInput rejected Unicode text (Win32 error ${code}). The target may be elevated or the input desktop may be unavailable.`
      );
    }
  };

  const releaseAllKeys = () => {
    for (const [vk, extended] of heldKeys.entries()) {
      try {
        sendKey(vk, true, Boolean(extended));
      } catch {}
    }
    heldKeys.clear();
  };

  const waitCancelable = (durationMs, expectedGeneration) => {
    const total = Math.max(0, Number(durationMs) || 0);
    if (total === 0) {
      if (closed || expectedGeneration !== generation) {
        return Promise.reject(new Error('Desktop input was cancelled because Simulation was disabled'));
      }
      return Promise.resolve();
    }
    return new Promise((resolve, reject) => {
      const started = Date.now();
      const tick = () => {
        if (closed || expectedGeneration !== generation) {
          reject(new Error('Desktop input was cancelled because Simulation was disabled'));
          return;
        }
        const elapsed = Date.now() - started;
        if (elapsed >= total) {
          resolve();
          return;
        }
        setTimeout(tick, Math.min(15, total - elapsed));
      };
      setTimeout(tick, Math.min(15, total));
    });
  };

  const executeOperations = async (operations, expectedGeneration) => {
    const checkActive = () => {
      if (closed || expectedGeneration !== generation) {
        throw new Error('Desktop input was cancelled because Simulation was disabled');
      }
    };

    for (const op of operations) {
      checkActive();
      const opKind = String(op.kind || '');
      if (opKind === 'keys') {
        for (const key of op.events || []) {
          checkActive();
          const vk = Number(key.vk);
          const extended = Boolean(key.extended);
          const mode = String(key.mode || '');
          if (mode === 'down') {
            if (!heldKeys.has(vk)) {
              sendKey(vk, false, extended);
            }
            heldKeys.set(vk, extended);
          } else if (mode === 'up') {
            sendKey(vk, true, extended);
            heldKeys.delete(vk);
          } else {
            throw new Error(`Unsupported native key event mode: ${mode}`);
          }
        }
      } else if (opKind === 'text') {
        const text = String(op.text ?? '');
        const interval = Math.max(0, Number(op.interKeyDelayMs) || 0);
        if (interval > 0) {
          for (const cluster of splitGraphemeClusters(text)) {
            checkActive();
            sendUnicodeText(cluster);
            await waitCancelable(interval, expectedGeneration);
          }
        } else {
          checkActive();
          sendUnicodeText(text);
        }
      } else if (opKind === 'wait') {
        await waitCancelable(op.durationMs, expectedGeneration);
      } else if (opKind === 'brightness') {
        await runDisplayBrightness(String(op.direction || ''), spawnProcess, requestTimeoutMs);
      } else {
        throw new Error(`Unsupported native input operation: ${opKind}`);
      }

      const delayAfter = Math.max(0, Number(op.delayAfterMs) || 0);
      if (delayAfter > 0) {
        await waitCancelable(delayAfter, expectedGeneration);
      }
    }
    return { success: true };
  };

  const sendOperations = (operations) => {
    if (!Array.isArray(operations) || operations.length === 0) {
      return Promise.reject(new Error('There are no native input operations to send'));
    }
    const expectedGeneration = generation;
    const run = inputQueue.then(async () => {
      if (closed || expectedGeneration !== generation) {
        throw new Error('Desktop input was cancelled because Simulation was disabled');
      }
      ensureNative();
      const estimate = estimateOperationDuration(operations);
      if (estimate > MAX_SEQUENCE_DURATION_MS) {
        throw new Error(`A sequence cannot exceed ${MAX_SEQUENCE_DURATION_MS} milliseconds`);
      }
      try {
        return await executeOperations(operations, expectedGeneration);
      } catch (error) {
        releaseAllKeys();
        throw error;
      }
    });
    inputQueue = run.catch(() => undefined);
    return run;
  };

  const cancelAll = () => {
    generation += 1;
    const queued = inputQueue.then(() => {
      if (platform === 'win32' && !closed && nativeBindings) {
        releaseAllKeys();
      } else {
        heldKeys.clear();
      }
      return { success: true };
    });
    inputQueue = queued.catch(() => undefined);
    return queued;
  };

  const close = async () => {
    if (closed) return;
    await cancelAll().catch(() => undefined);
    closed = true;
    generation += 1;
    await inputQueue.catch(() => undefined);
    nativeBindings = null;
  };

  const prewarm = async () => {
    try {
      ensureNative();
      return { success: true };
    } catch (error) {
      return { success: false, error: String(error?.message || error) };
    }
  };

  return { sendOperations, cancelAll, close, prewarm };
}

module.exports = {
  BRIGHTNESS_WMI_SCRIPT,
  buildUnicodeInputs,
  createWindowsInputAdapter,
  getKoffiSendInputBindings,
  splitGraphemeClusters,
};

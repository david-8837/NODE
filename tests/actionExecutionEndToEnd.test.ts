import { EventEmitter } from 'node:events';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const {
  createWindowsInputAdapter,
  createDesktopActionExecutor,
} = require('../electron/desktopExecution.cjs');

type RecordedInputCall = {
  nInputs: number;
  inputs: Array<{ type: number; u: { ki: { wVk: number; wScan: number; dwFlags: number } } }>;
  cbSize: number;
};

function decodeSendInputBatch(
  inputs: Array<{ type: number; u: { ki: { wVk: number; wScan: number; dwFlags: number } } }>
) {
  let text = '';
  const keys: Array<{ vk: number; keyUp: boolean }> = [];
  for (let i = 0; i < inputs.length; i += 1) {
    const { wVk, wScan, dwFlags } = inputs[i].u.ki;
    const isUnicode = (dwFlags & 0x0004) !== 0;
    const isKeyUp = (dwFlags & 0x0002) !== 0;
    if (isUnicode) {
      if (!isKeyUp) text += String.fromCharCode(wScan);
    } else if (wVk === 0x0d && inputs[i + 1]?.u.ki.wVk === 0x0d && !isKeyUp) {
      text += '\n';
    } else if (wVk === 0x09 && inputs[i + 1]?.u.ki.wVk === 0x09 && !isKeyUp) {
      text += '\t';
    } else if (wVk !== 0x0d && wVk !== 0x09) {
      keys.push({ vk: wVk, keyUp: isKeyUp });
    }
  }
  return { text, keys };
}

function createFakeKoffiDriver() {
  const sendCalls: RecordedInputCall[] = [];
  const spawnAttempts: Array<{ command: string; args: string[] }> = [];

  const loadKoffi = () => ({
    struct: (_name: string, fields: Record<string, string>) => ({ fields }),
    union: (_name: string, fields: Record<string, unknown>) => ({ fields }),
    sizeof: () => 40,
    load: (dll: string) => {
      if (dll === 'user32.dll') {
        return {
          func: () => (nInputs: number, inputs: RecordedInputCall['inputs'], cbSize: number) => {
            sendCalls.push({ nInputs, inputs, cbSize });
            return nInputs;
          },
        };
      }
      return {
        func: () => () => 0,
      };
    },
  });

  const spawnProcess = (command: string, args: string[]) => {
    spawnAttempts.push({ command, args });
    throw new Error(`Unexpected PowerShell spawn: ${command}`);
  };

  return { sendCalls, spawnAttempts, loadKoffi, spawnProcess };
}

async function bootExecutor() {
  const driver = createFakeKoffiDriver();
  const execCalls: Array<{ command: string; args: string[] }> = [];
  const launches: string[] = [];
  const opened: string[] = [];
  const executor = createDesktopActionExecutor({
    platform: 'win32',
    inputAdapter: createWindowsInputAdapter({
      platform: 'win32',
      loadKoffi: driver.loadKoffi,
      spawnProcess: driver.spawnProcess,
    }),
    spawnProcess: (filePath: string) => {
      launches.push(filePath);
      const handle = new EventEmitter() as EventEmitter & { unref: () => void };
      handle.unref = () => {};
      setImmediate(() => handle.emit('spawn'));
      return handle;
    },
    execFile: (
      command: string,
      args: string[],
      _options: unknown,
      callback: (e: null, out: string, err: string) => void
    ) => {
      execCalls.push({ command, args });
      callback(null, 'ok', '');
      return new EventEmitter();
    },
    openExternal: async (url: string) => {
      opened.push(url);
    },
  });
  await executor.setSimulationEnabled(true);
  return { executor, driver, execCalls, launches, opened };
}

describe('Multi-Action and Smart Text execution (in-process koffi SendInput)', () => {
  it('executes a Smart Text action directly via SendInput without spawning PowerShell', async () => {
    const { executor, driver } = await bootExecutor();
    try {
      const result = await executor.execute({ type: 'Text', value: 'i love you' });
      expect(result).toMatchObject({ success: true });
      expect(driver.spawnAttempts).toHaveLength(0);
      expect(driver.sendCalls).toHaveLength(1);
      expect(driver.sendCalls[0].cbSize).toBe(40);
      expect(decodeSendInputBatch(driver.sendCalls[0].inputs).text).toBe('i love you');
    } finally {
      await executor.close();
    }
  });

  it('executes a whole Multi-Action sequence in order, dropping no step', async () => {
    const { executor, driver } = await bootExecutor();
    try {
      const result = await executor.execute({
        type: 'Sequence',
        steps: [
          { kind: 'key', value: 'Ctrl+C' },
          { kind: 'wait', durationMs: 5 },
          { kind: 'text', value: 'pasted' },
          { kind: 'key', value: 'Enter' },
        ],
      });
      expect(result).toMatchObject({ success: true });
      expect(driver.spawnAttempts).toHaveLength(0);
      // Ctrl down, C down, C up, Ctrl up (4) + pasted text (1) + Enter down, Enter up (2)
      expect(driver.sendCalls.length).toBeGreaterThanOrEqual(7);
      const textBatches = driver.sendCalls
        .map((call) => decodeSendInputBatch(call.inputs).text)
        .filter(Boolean);
      expect(textBatches).toContain('pasted');
    } finally {
      await executor.close();
    }
  });

  it('handles long, Unicode and multiline text in-process without touching a command line', async () => {
    const { executor, driver } = await bootExecutor();
    try {
      const samples = [
        '  leading and trailing  ',
        "punctuation: !@#$%^&*()_+-=[]{};\\':\",.<>/?`~",
        'Unicode: café naïve ✓ 日本語 🎉❤️',
        'line one\nline two\r\nline three\ttabbed',
        'x'.repeat(8000),
      ];
      for (const value of samples) {
        expect(await executor.execute({ type: 'Text', value })).toMatchObject({ success: true });
      }
      const decoded = driver.sendCalls.map((call) => decodeSendInputBatch(call.inputs).text);
      expect(decoded).toEqual([
        '  leading and trailing  ',
        "punctuation: !@#$%^&*()_+-=[]{};\\':\",.<>/?`~",
        'Unicode: café naïve ✓ 日本語 🎉❤️',
        'line one\nline two\nline three\ttabbed',
        'x'.repeat(8000),
      ]);
      expect(driver.spawnAttempts).toHaveLength(0);
    } finally {
      await executor.close();
    }
  });

  it('serializes rapid repeated presses without overlap or duplication', async () => {
    const { executor, driver } = await bootExecutor();
    try {
      const presses = Array.from({ length: 12 }, (_, i) => `press-${i}`);
      const results = await Promise.all(
        presses.map((value) => executor.execute({ type: 'Text', value }))
      );
      expect(results.every((r: { success: boolean }) => r.success)).toBe(true);
      expect(driver.sendCalls.map((c) => decodeSendInputBatch(c.inputs).text)).toEqual(presses);
    } finally {
      await executor.close();
    }
  });

  it('leaves the passing CMD handler on execFile, untouched by the native input adapter', async () => {
    const { executor, execCalls, launches, driver } = await bootExecutor();
    try {
      const denied = await executor.execute({ type: 'Cmd', value: 'start calc' });
      expect(denied.success).toBe(false);
      expect(execCalls).toHaveLength(0);

      const result = await executor.execute(
        { type: 'Cmd', value: 'start calc' },
        { allowTerminal: true, commandConsent: true }
      );
      expect(result).toMatchObject({ success: true });
      expect(launches.some((file) => /calc\.exe$/i.test(file))).toBe(true);

      const echoed = await executor.execute(
        { type: 'Cmd', value: 'echo safe' },
        { allowTerminal: true, commandConsent: true }
      );
      expect(echoed).toMatchObject({ success: true });
      expect(execCalls.length).toBeGreaterThan(0);
      expect(driver.sendCalls).toHaveLength(0);
    } finally {
      await executor.close();
    }
  });

  it('still blocks an unsafe command rather than executing it', async () => {
    const { executor, execCalls } = await bootExecutor();
    try {
      const result = await executor.execute({ type: 'Cmd', value: 'powershell -c whoami' });
      expect(result.success).toBe(false);
      expect(execCalls).toHaveLength(0);
    } finally {
      await executor.close();
    }
  });

  it('opens a website through the external handler, not SendInput', async () => {
    const { executor, opened, driver } = await bootExecutor();
    try {
      const result = await executor.execute({ type: 'Web', value: 'example.com' });
      expect(result).toMatchObject({ success: true });
      expect(opened).toEqual(['https://example.com/']);
      expect(driver.sendCalls).toHaveLength(0);
    } finally {
      await executor.close();
    }
  });
});

import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const { createWindowsInputAdapter } = require('../electron/desktopExecution.cjs');

function createFakeKoffiDriver() {
  const sendCalls: Array<{
    nInputs: number;
    inputs: Array<{ type: number; u: { ki: { wVk: number; wScan: number; dwFlags: number } } }>;
    cbSize: number;
  }> = [];
  let spawnCount = 0;

  const loadKoffi = () => ({
    struct: (_name: string, fields: Record<string, string>) => ({ fields }),
    union: (_name: string, fields: Record<string, unknown>) => ({ fields }),
    sizeof: () => 40,
    load: (dll: string) => {
      if (dll === 'user32.dll') {
        return {
          func: () => (nInputs: number, inputs: typeof sendCalls[number]['inputs'], cbSize: number) => {
            sendCalls.push({ nInputs, inputs, cbSize });
            return nInputs;
          },
        };
      }
      return { func: () => () => 0 };
    },
  });

  const spawnProcess = () => {
    spawnCount += 1;
    throw new Error('PowerShell spawn should not be reached');
  };

  return {
    loadKoffi,
    spawnProcess,
    sendCalls,
    get spawnCount() {
      return spawnCount;
    },
  };
}

describe('Windows input adapter (in-process koffi SendInput, zero PowerShell spawn)', () => {
  it('prewarms in-process without spawning PowerShell', async () => {
    const driver = createFakeKoffiDriver();
    const adapter = createWindowsInputAdapter({
      platform: 'win32',
      loadKoffi: driver.loadKoffi,
      spawnProcess: driver.spawnProcess,
    });
    try {
      const result = await adapter.prewarm();
      expect(result).toEqual({ success: true });
      expect(driver.spawnCount).toBe(0);
    } finally {
      await adapter.close();
    }
  });

  it('sends arbitrarily long Unicode text directly to SendInput without spawning any process', async () => {
    const driver = createFakeKoffiDriver();
    const adapter = createWindowsInputAdapter({
      platform: 'win32',
      loadKoffi: driver.loadKoffi,
      spawnProcess: driver.spawnProcess,
    });
    try {
      const text = `i love you \u{1F496}\nnaïve café — Ωmega\ttabbed ${'x'.repeat(5000)}`;
      const result = await adapter.sendOperations([
        { kind: 'text', text, interKeyDelayMs: 0, delayAfterMs: 0 },
      ]);
      expect(result).toEqual({ success: true });
      expect(driver.spawnCount).toBe(0);
      expect(driver.sendCalls).toHaveLength(1);
      expect(driver.sendCalls[0].cbSize).toBe(40);
    } finally {
      await adapter.close();
    }
  });

  it('releases held keys when cancelAll is called', async () => {
    const driver = createFakeKoffiDriver();
    const adapter = createWindowsInputAdapter({
      platform: 'win32',
      loadKoffi: driver.loadKoffi,
      spawnProcess: driver.spawnProcess,
    });
    try {
      await adapter.sendOperations([
        { kind: 'keys', events: [{ vk: 0x11, mode: 'down', extended: false }], delayAfterMs: 0 },
      ]);
      await adapter.cancelAll();
      const lastCall = driver.sendCalls[driver.sendCalls.length - 1];
      expect(lastCall.inputs[0].u.ki.wVk).toBe(0x11);
      expect(lastCall.inputs[0].u.ki.dwFlags & 0x0002).toBe(0x0002);
    } finally {
      await adapter.close();
    }
  });

  it('refuses non-win32 platforms cleanly without loading koffi or spawning', async () => {
    const driver = createFakeKoffiDriver();
    const linux = createWindowsInputAdapter({
      platform: 'linux',
      loadKoffi: driver.loadKoffi,
      spawnProcess: driver.spawnProcess,
    });
    const result = await linux.prewarm();
    expect(result.success).toBe(false);
    expect(driver.spawnCount).toBe(0);
    await linux.close();
  });
});

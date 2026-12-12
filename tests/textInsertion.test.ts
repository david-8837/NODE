import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const {
  createWindowsInputAdapter,
  createDesktopActionExecutor,
  normalizePayload,
  buildUnicodeInputs,
  splitGraphemeClusters,
} = require('../electron/desktopExecution.cjs');

type InputStruct = {
  type: number;
  u: { ki: { wVk: number; wScan: number; dwFlags: number } };
};

function decodeTextInputs(inputs: InputStruct[]) {
  let out = '';
  for (let i = 0; i < inputs.length; i += 1) {
    const { wVk, wScan, dwFlags } = inputs[i].u.ki;
    const isUnicode = (dwFlags & 0x0004) !== 0;
    const isKeyUp = (dwFlags & 0x0002) !== 0;
    if (isUnicode) {
      if (!isKeyUp) out += String.fromCharCode(wScan);
    } else if (wVk === 0x0d && !isKeyUp) {
      out += '\n';
    } else if (wVk === 0x09 && !isKeyUp) {
      out += '\t';
    }
  }
  return out;
}

function createFakeKoffiDriver({ rejectAfter = Infinity } = {}) {
  const batches: InputStruct[][] = [];
  let loadCount = 0;
  let spawnCount = 0;

  const loadKoffi = () => {
    loadCount += 1;
    return {
      struct: (_name: string, fields: Record<string, string>) => ({ fields }),
      union: (_name: string, fields: Record<string, unknown>) => ({ fields }),
      sizeof: () => 40,
      load: (dll: string) => {
        if (dll === 'user32.dll') {
          return {
            func: () => (nInputs: number, inputs: InputStruct[]) => {
              batches.push(inputs);
              if (batches.length > rejectAfter) return Math.max(0, nInputs - 1);
              return nInputs;
            },
          };
        }
        return { func: () => () => 5 };
      },
    };
  };

  const spawnProcess = () => {
    spawnCount += 1;
    throw new Error('PowerShell spawn should not be used for text insertion');
  };

  return {
    loadKoffi,
    spawnProcess,
    batches,
    get loadCount() {
      return loadCount;
    },
    get spawnCount() {
      return spawnCount;
    },
  };
}

describe('Smart Text Insertion under rapid repeated presses', () => {
  it('serializes overlapping presses in press order without interleaving', async () => {
    const driver = createFakeKoffiDriver();
    const adapter = createWindowsInputAdapter({
      platform: 'win32',
      loadKoffi: driver.loadKoffi,
      spawnProcess: driver.spawnProcess,
    });

    const presses = Array.from({ length: 20 }, () =>
      adapter.sendOperations([{ kind: 'text', text: 'i love you', interKeyDelayMs: 0, delayAfterMs: 0 }])
    );
    const results = await Promise.all(presses);

    expect(results.every((r: { success: boolean }) => r.success)).toBe(true);
    expect(driver.batches).toHaveLength(20);
    expect(driver.batches.every((batch) => decodeTextInputs(batch) === 'i love you')).toBe(true);
    expect(driver.spawnCount).toBe(0);
    await adapter.close();
  });

  it('preserves press order when different texts are queued back to back', async () => {
    const driver = createFakeKoffiDriver();
    const adapter = createWindowsInputAdapter({
      platform: 'win32',
      loadKoffi: driver.loadKoffi,
      spawnProcess: driver.spawnProcess,
    });

    const texts = ['first', 'second', 'third', 'fourth', 'fifth'];
    await Promise.all(
      texts.map((text) =>
        adapter.sendOperations([{ kind: 'text', text, interKeyDelayMs: 0, delayAfterMs: 0 }])
      )
    );

    expect(driver.batches.map(decodeTextInputs)).toEqual(texts);
    await adapter.close();
  });

  it('initializes koffi once and never spawns a competing worker process', async () => {
    const driver = createFakeKoffiDriver();
    const adapter = createWindowsInputAdapter({
      platform: 'win32',
      loadKoffi: driver.loadKoffi,
      spawnProcess: driver.spawnProcess,
    });

    await Promise.all(
      Array.from({ length: 8 }, () =>
        adapter.sendOperations([{ kind: 'text', text: 'x', interKeyDelayMs: 0, delayAfterMs: 0 }])
      )
    );

    expect(driver.loadCount).toBe(1);
    expect(driver.spawnCount).toBe(0);
    await adapter.close();
  });

  it('carries Unicode, punctuation, spaces and multiline text through unchanged', async () => {
    const driver = createFakeKoffiDriver();
    const executor = createDesktopActionExecutor({
      platform: 'win32',
      inputAdapter: createWindowsInputAdapter({
        platform: 'win32',
        loadKoffi: driver.loadKoffi,
        spawnProcess: driver.spawnProcess,
      }),
    });
    await executor.setSimulationEnabled(true);

    const samples = [
      'i love you',
      '  leading and trailing  ',
      "punctuation: !@#$%^&*()_+-=[]{};':\",.<>/?`~",
      'Unicode: café naïve ✓ 日本語 🎉❤️',
      'line one\nline two\r\nline three\ttabbed',
    ];
    for (const text of samples) {
      expect(await executor.execute({ type: 'Text', value: text })).toMatchObject({ success: true });
    }

    expect(driver.batches.map(decodeTextInputs)).toEqual([
      'i love you',
      '  leading and trailing  ',
      "punctuation: !@#$%^&*()_+-=[]{};':\",.<>/?`~",
      'Unicode: café naïve ✓ 日本語 🎉❤️',
      'line one\nline two\nline three\ttabbed',
    ]);
    await executor.close();
  });

  it('does not silently truncate or alter text during normalization', () => {
    for (const text of ['i love you', '🎉 family emoji', 'a\r\nb', 'tab\there', ' trailing ']) {
      const normalized = normalizePayload({ type: 'Text', value: text });
      expect(normalized.ok).toBe(true);
      expect(normalized.operations[0].text).toBe(text);
    }
  });
});

describe('koffi SendInput text injection contract', () => {
  it('injects the whole string in one atomic SendInput batch', async () => {
    const driver = createFakeKoffiDriver();
    const adapter = createWindowsInputAdapter({
      platform: 'win32',
      loadKoffi: driver.loadKoffi,
    });
    await adapter.sendOperations([{ kind: 'text', text: 'hello', interKeyDelayMs: 0, delayAfterMs: 0 }]);
    expect(driver.batches).toHaveLength(1);
    expect(driver.batches[0]).toHaveLength(10); // 5 chars * (down + up)
    await adapter.close();
  });

  it('maps newlines and tabs to real virtual keys and collapses CRLF to one Enter', () => {
    const inputs = buildUnicodeInputs('a\r\nb\tc');
    expect(inputs.map((inp: InputStruct) => [inp.u.ki.wVk, inp.u.ki.wScan, inp.u.ki.dwFlags])).toEqual([
      [0, 'a'.charCodeAt(0), 0x0004],
      [0, 'a'.charCodeAt(0), 0x0006],
      [0x0d, 0, 0],
      [0x0d, 0, 0x0002],
      [0, 'b'.charCodeAt(0), 0x0004],
      [0, 'b'.charCodeAt(0), 0x0006],
      [0x09, 0, 0],
      [0x09, 0, 0x0002],
      [0, 'c'.charCodeAt(0), 0x0004],
      [0, 'c'.charCodeAt(0), 0x0006],
    ]);
  });

  it('keeps surrogate pairs adjacent in the same batch so non-BMP characters survive', () => {
    const emoji = '🎉';
    const inputs = buildUnicodeInputs(emoji);
    expect(inputs).toHaveLength(4); // high down, high up, low down, low up
    expect(inputs[0].u.ki.wScan).toBe(emoji.charCodeAt(0));
    expect(inputs[2].u.ki.wScan).toBe(emoji.charCodeAt(1));
  });

  it('still honours explicit user pacing without splitting grapheme clusters', async () => {
    const clusters = splitGraphemeClusters('a🎉b');
    expect(clusters).toEqual(['a', '🎉', 'b']);

    const driver = createFakeKoffiDriver();
    const adapter = createWindowsInputAdapter({
      platform: 'win32',
      loadKoffi: driver.loadKoffi,
    });
    await adapter.sendOperations([{ kind: 'text', text: 'a🎉b', interKeyDelayMs: 1, delayAfterMs: 0 }]);
    expect(driver.batches).toHaveLength(3);
    expect(driver.batches.map(decodeTextInputs)).toEqual(['a', '🎉', 'b']);
    await adapter.close();
  });

  it('verifies the full batch was accepted rather than assuming partial success', async () => {
    const driver = createFakeKoffiDriver({ rejectAfter: 0 });
    const adapter = createWindowsInputAdapter({
      platform: 'win32',
      loadKoffi: driver.loadKoffi,
    });
    await expect(
      adapter.sendOperations([{ kind: 'text', text: 'fail', interKeyDelayMs: 0, delayAfterMs: 0 }])
    ).rejects.toThrow(/SendInput rejected Unicode text/i);
    await adapter.close();
  });
});

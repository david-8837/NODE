'use strict';


const MAX_ACTION_TEXT = 32 * 1024;
const MAX_SEQUENCE_STEPS = 256;
const MAX_DELAY_MS = 60_000;
const MAX_SEQUENCE_DURATION_MS = 120_000;
const MAX_COMMAND_TIMEOUT_MS = 30_000;

const KEY_ALIASES = Object.freeze({
  win: 0x5b,
  windows: 0x5b,
  'windows key': 0x5b,
  lwin: 0x5b,
  'left win': 0x5b,
  rwin: 0x5c,
  'right win': 0x5c,
  gui: 0x5b,
  cmd: 0x5b,
  command: 0x5b,
  meta: 0x5b,
  super: 0x5b,
  ctrl: 0x11,
  control: 0x11,
  lctrl: 0xa2,
  'left ctrl': 0xa2,
  rctrl: 0xa3,
  'right ctrl': 0xa3,
  alt: 0x12,
  lalt: 0xa4,
  'left alt': 0xa4,
  ralt: 0xa5,
  'right alt': 0xa5,
  option: 0x12,
  shift: 0x10,
  lshift: 0xa0,
  'left shift': 0xa0,
  rshift: 0xa1,
  'right shift': 0xa1,
  enter: 0x0d,
  return: 0x0d,
  esc: 0x1b,
  escape: 0x1b,
  tab: 0x09,
  space: 0x20,
  'space bar': 0x20,
  spc: 0x20,
  backspace: 0x08,
  bksp: 0x08,
  back: 0x08,
  delete: 0x2e,
  del: 0x2e,
  insert: 0x2d,
  ins: 0x2d,
  home: 0x24,
  end: 0x23,
  pageup: 0x21,
  pgup: 0x21,
  'page up': 0x21,
  pagedown: 0x22,
  pgdn: 0x22,
  'page down': 0x22,
  up: 0x26,
  arrowup: 0x26,
  'arrow up': 0x26,
  down: 0x28,
  arrowdown: 0x28,
  'arrow down': 0x28,
  left: 0x25,
  arrowleft: 0x25,
  'arrow left': 0x25,
  right: 0x27,
  arrowright: 0x27,
  'arrow right': 0x27,
  'right arrow': 0x27,
  'left arrow': 0x25,
  'up arrow': 0x26,
  'down arrow': 0x28,
  tilde: 0xc0,
  backtick: 0xc0,
  '`': 0xc0,
  backslash: 0xdc,
  '\\': 0xdc,
  slash: 0xbf,
  '/': 0xbf,
  minus: 0xbd,
  '-': 0xbd,
  underscore: 0xbd,
  equal: 0xbb,
  equals: 0xbb,
  '=': 0xbb,
  plus: 0xbb,
  '[': 0xdb,
  'left bracket': 0xdb,
  ']': 0xdd,
  'right bracket': 0xdd,
  ';': 0xba,
  semicolon: 0xba,
  quote: 0xde,
  apostrophe: 0xde,
  "'": 0xde,
  ',': 0xbc,
  comma: 0xbc,
  '.': 0xbe,
  period: 0xbe,
  lock: 0x14,
  capslock: 0x14,
  'caps lock': 0x14,
  numlock: 0x90,
  'num lock': 0x90,
  scrolllock: 0x91,
  'scroll lock': 0x91,
  pause: 0x13,
  break: 0x13,
  printscreen: 0x2c,
  prtscr: 0x2c,
  'print screen': 0x2c,
  volumeup: 0xaf,
  volup: 0xaf,
  'volume up': 0xaf,
  'volume +': 0xaf,
  'vol +': 0xaf,
  'volume+': 0xaf,
  'vol+': 0xaf,
  kc_volu: 0xaf,
  volumedown: 0xae,
  voldown: 0xae,
  'volume down': 0xae,
  'volume -': 0xae,
  'vol -': 0xae,
  'volume-': 0xae,
  'vol-': 0xae,
  kc_vold: 0xae,
  mute: 0xad,
  'audio mute': 0xad,
  'media mute': 0xad,
  kc_mute: 0xad,
  play: 0xb3,
  pausemedia: 0xb3,
  'play/pause': 0xb3,
  'play / pause': 0xb3,
  'media play': 0xb3,
  next: 0xb0,
  'next track': 0xb0,
  prev: 0xb1,
  'prev track': 0xb1,
  'previous track': 0xb1,
  stop: 0xb2,
  'media stop': 0xb2,
  power: 0x5e,
  'power down': 0x5e,
  sleep: 0x5f,
  wake: 0x63,
  'browser back': 0xa6,
  'browser forward': 0xa7,
  'browser refresh': 0xa8,
  'browser stop': 0xa9,
  'browser search': 0xaa,
  'browser favorites': 0xab,
  'browser home': 0xac,
  'launch mail': 0xb4,
  'launch media': 0xb5,
  'launch app 1': 0xb6,
  'launch app 2': 0xb7,
  'num 0': 0x60,
  'num 1': 0x61,
  'num 2': 0x62,
  'num 3': 0x63,
  'num 4': 0x64,
  'num 5': 0x65,
  'num 6': 0x66,
  'num 7': 0x67,
  'num 8': 0x68,
  'num 9': 0x69,
  'num +': 0x6b,
  'num -': 0x6d,
  'num *': 0x6a,
  'num /': 0x6f,
  'num .': 0x6e,
  'num enter': 0x0d,
});

const SHIFTED_SYMBOLS = Object.freeze({
  '!': '1',
  '@': '2',
  '#': '3',
  '$': '4',
  '%': '5',
  '^': '6',
  '&': '7',
  '*': '8',
  '(': '9',
  ')': '0',
  '_': '-',
  '+': '=',
  '{': '[',
  '}': ']',
  '|': '\\',
  ':': ';',
  '"': "'",
  '~': '`',
  '<': ',',
  '>': '.',
  '?': '/',
});

const PUNCTUATION_KEYS = Object.freeze({
  '`': 0xc0,
  '-': 0xbd,
  '=': 0xbb,
  '[': 0xdb,
  ']': 0xdd,
  '\\': 0xdc,
  ';': 0xba,
  "'": 0xde,
  ',': 0xbc,
  '.': 0xbe,
  '/': 0xbf,
});

const EXTENDED_KEYS = new Set([
  0x13, 0x21, 0x22, 0x23, 0x24, 0x25, 0x26, 0x27, 0x2c, 0x2d, 0x2e,
  0x5b, 0x5c, 0x5e, 0x5f, 0xa2, 0xa3, 0xa4, 0xa5, 0xa6, 0xa7, 0xa8,
  0xa9, 0xaa, 0xab, 0xac, 0xad, 0xae, 0xaf, 0xb0, 0xb1, 0xb2, 0xb3,
  0xb4, 0xb5, 0xb6, 0xb7,
]);
const MODIFIER_KEYS = new Set([
  0x10, 0x11, 0x12, 0x5b, 0x5c, 0xa0, 0xa1, 0xa2, 0xa3, 0xa4, 0xa5,
]);
function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function canonicalKeyName(value) {
  return String(value).trim().toLowerCase().replace(/\s+/g, ' ');
}

const DISPLAY_BRIGHTNESS_ACTIONS = Object.freeze({
  'bright up': 'up',
  'brightness up': 'up',
  'brightness +': 'up',
  'bright down': 'down',
  'brightness down': 'down',
  'brightness -': 'down',
});

function displayBrightnessDirection(value) {
  return DISPLAY_BRIGHTNESS_ACTIONS[canonicalKeyName(value)] || null;
}

function parseKeyCombo(rawValue) {
  if (typeof rawValue !== 'string') return { ok: false, error: 'Key binding must be text' };
  const raw = rawValue.trim();
  if (!raw) return { ok: false, error: 'Empty key binding' };
  if (raw.length > 256) return { ok: false, error: 'Key binding is too long' };

  const addToken = (token, output) => {
    const name = canonicalKeyName(token);
    if (!name) return { ok: true };
    if (name === 'mod') {
      output.push({ vk: 0x11, name: 'ctrl', extended: false });
      return { ok: true };
    }
    if (Object.prototype.hasOwnProperty.call(KEY_ALIASES, name)) {
      const vk = KEY_ALIASES[name];
      output.push({ vk, name, extended: name === 'num enter' || EXTENDED_KEYS.has(vk) });
      return { ok: true };
    }
    if (/^f(?:[1-9]|1[0-2])$/.test(name)) {
      const vk = 0x70 + Number(name.slice(1)) - 1;
      output.push({ vk, name, extended: false });
      return { ok: true };
    }
    if (/^f(?:1[3-9]|2[0-4])$/.test(name)) {
      const vk = 0x7c + Number(name.slice(1)) - 13;
      output.push({ vk, name, extended: false });
      return { ok: true };
    }
    if (/^[a-z]$/.test(name)) {
      output.push({ vk: name.toUpperCase().charCodeAt(0), name, extended: false });
      return { ok: true };
    }
    if (/^[0-9]$/.test(name)) {
      output.push({ vk: name.charCodeAt(0), name, extended: false });
      return { ok: true };
    }
    if (Object.prototype.hasOwnProperty.call(PUNCTUATION_KEYS, name)) {
      const vk = PUNCTUATION_KEYS[name];
      output.push({ vk, name, extended: false });
      return { ok: true };
    }
    return { ok: false, error: `Unsupported key: ${token}` };
  };

  const appendPrintable = (value, output) => {
    if (SHIFTED_SYMBOLS[value] !== undefined) {
      output.push({ vk: 0x10, name: 'shift', extended: false });
      return addToken(SHIFTED_SYMBOLS[value], output);
    }
    return addToken(value, output);
  };

  const isKnownToken = (value) => {
    const name = canonicalKeyName(value);
    return Boolean(
      name &&
      (name === 'mod' ||
        Object.prototype.hasOwnProperty.call(KEY_ALIASES, name) ||
        Object.prototype.hasOwnProperty.call(PUNCTUATION_KEYS, name) ||
        /^[a-z0-9]$/.test(name) ||
        /^f(?:[1-9]|1[0-2])$/.test(name) ||
        /^f(?:1[3-9]|2[0-4])$/.test(name) ||
        /^[~`!@#$%^&*()_+{}|:\"<>?]$/.test(name))
    );
  };

  const appendGroup = (group, output) => {
    const name = canonicalKeyName(group);
    if (isKnownToken(name)) return appendPrintable(name, output);
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length > 1 && parts.every(isKnownToken)) {
      for (const part of parts) {
        const result = appendPrintable(part, output);
        if (!result.ok) return result;
      }
      return { ok: true };
    }
    return { ok: false, error: `Unsupported key: ${group.trim()}` };
  };

  const parsed = [];
  let expression = raw;
  if (expression.length > 2 && expression.startsWith('(') && expression.endsWith(')')) {
    expression = expression.slice(1, -1).trim();
  }
  const directName = canonicalKeyName(expression);
  if (Object.prototype.hasOwnProperty.call(KEY_ALIASES, directName)) {
    const result = addToken(directName, parsed);
    if (!result.ok) return result;
  } else {
    // A trailing plus is a real key when it follows a chord, e.g. Ctrl + +.
    const plusChord = expression.match(/^(.*\S)\s*\+\s*\+\s*$/);
    const hasChordSeparator = expression.includes('+') && !plusChord;
    if ((!hasChordSeparator || expression.length === 1) && !plusChord && isKnownToken(directName)) {
      const result = appendPrintable(directName, parsed);
      if (!result.ok) return result;
    } else {
      const groups = (plusChord ? plusChord[1] : expression)
        .replace(/num\s*\+/gi, 'num __plus__')
        .split('+')
        .map((group) => group.replace(/__plus__/gi, '+'));
      for (const group of groups) {
        if (!group.trim()) return { ok: false, error: `Unsupported key: ${group}` };
        const result = appendGroup(group, parsed);
        if (!result.ok) return result;
      }
      if (plusChord) {
        const result = appendPrintable('+', parsed);
        if (!result.ok) return result;
      }
    }
  }

  const unique = [];
  const seen = new Set();
  for (const key of parsed) {
    if (seen.has(key.vk)) continue;
    seen.add(key.vk);
    unique.push(key);
  }
  if (unique.length === 0) return { ok: false, error: `Could not parse keys from: ${raw}` };
  if (unique.length > 8) return { ok: false, error: 'A key combination cannot contain more than eight keys' };

  const modifiers = unique.filter((key) => MODIFIER_KEYS.has(key.vk));
  const ordinary = unique.filter((key) => !MODIFIER_KEYS.has(key.vk));
  return { ok: true, keys: [...modifiers, ...ordinary] };
}

function parseShortcutToVK(rawValue) {
  const parsed = parseKeyCombo(rawValue);
  return parsed.ok ? parsed.keys.map((key) => key.vk) : [];
}

function boundedDelay(value, fieldName = 'Delay') {
  if (value === undefined || value === null || value === '') return 0;
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0 || number > MAX_DELAY_MS) {
    throw new Error(`${fieldName} must be between 0 and ${MAX_DELAY_MS} milliseconds`);
  }
  return Math.round(number);
}

function normalizeKeyMode(mode) {
  const value = String(mode || 'press-release').toLowerCase();
  if (value === 'down' || value === 'key-down') return 'press';
  if (value === 'up' || value === 'key-up') return 'release';
  if (value === 'tap') return 'press-release';
  return value;
}

function createKeyOperation(keys, mode = 'press-release', delayAfterMs = 0) {
  const normalizedMode = normalizeKeyMode(mode);
  if (!['press-release', 'press', 'release'].includes(normalizedMode)) {
    throw new Error(`Unsupported key event mode: ${mode}`);
  }
  const ordered = normalizedMode === 'release' ? [...keys].reverse() : keys;
  const events = [];
  if (normalizedMode === 'press-release') {
    for (const key of ordered) events.push({ vk: key.vk, extended: key.extended, mode: 'down' });
    for (const key of [...ordered].reverse()) events.push({ vk: key.vk, extended: key.extended, mode: 'up' });
  } else {
    for (const key of ordered) {
      events.push({
        vk: key.vk,
        extended: key.extended,
        mode: normalizedMode === 'press' ? 'down' : 'up',
      });
    }
  }
  return { kind: 'keys', events, delayAfterMs };
}

function estimateOperationDuration(operations) {
  return operations.reduce((sum, operation) => {
    if (operation.kind === 'wait') return sum + operation.durationMs;
    const textLength = operation.kind === 'text' ? [...operation.text].length : 0;
    return sum + boundedDelay(operation.delayAfterMs) + textLength * boundedDelay(operation.interKeyDelayMs);
  }, 0);
}

function parseSequenceSteps(steps) {
  if (!Array.isArray(steps) || steps.length === 0) {
    return { ok: false, error: 'A sequence must contain at least one step' };
  }
  if (steps.length > MAX_SEQUENCE_STEPS) {
    return { ok: false, error: `A sequence cannot contain more than ${MAX_SEQUENCE_STEPS} steps` };
  }

  try {
    const operations = [];
    let totalTextLength = 0;
    for (const [index, step] of steps.entries()) {
      if (typeof step === 'string') {
        const parsed = parseKeyCombo(step);
        if (!parsed.ok) throw new Error(`Sequence step ${index + 1}: ${parsed.error}`);
        operations.push(createKeyOperation(parsed.keys));
        continue;
      }
      if (!isRecord(step)) throw new Error(`Sequence step ${index + 1} is invalid`);
      const kind = String(step.kind || step.type || 'key').toLowerCase();
      const delayAfterMs = boundedDelay(step.delayAfterMs, `Step ${index + 1} delay`);
      if (kind === 'wait' || kind === 'delay') {
        const durationMs = boundedDelay(step.durationMs ?? step.value, `Step ${index + 1} wait`);
        operations.push({ kind: 'wait', durationMs, delayAfterMs: 0 });
        continue;
      }
      if (kind === 'text') {
        if (typeof step.value !== 'string' && typeof step.text !== 'string') {
          throw new Error(`Sequence step ${index + 1} text must be a string`);
        }
        const text = String(step.value ?? step.text ?? '');
        if (text.length > MAX_ACTION_TEXT) throw new Error(`Sequence text exceeds ${MAX_ACTION_TEXT} characters`);
        totalTextLength += text.length;
        if (totalTextLength > MAX_ACTION_TEXT) {
          throw new Error(`A sequence cannot contain more than ${MAX_ACTION_TEXT} total text characters`);
        }
        if (!text) continue;
        operations.push({
          kind: 'text',
          text,
          interKeyDelayMs: boundedDelay(step.interKeyDelayMs, `Step ${index + 1} text delay`),
          delayAfterMs,
        });
        continue;
      }
      if (kind !== 'key' && kind !== 'shortcut') {
        throw new Error(`Sequence step ${index + 1} has unsupported type: ${kind}`);
      }
      const value = String(step.key ?? step.keyLabel ?? step.value ?? step.binding ?? '').trim();
      const parsed = parseKeyCombo(value);
      if (!parsed.ok) throw new Error(`Sequence step ${index + 1}: ${parsed.error}`);
      operations.push(createKeyOperation(parsed.keys, step.mode || 'press-release', delayAfterMs));
    }

    if (operations.length === 0) return { ok: false, error: 'A sequence must contain at least one executable step' };
    if (estimateOperationDuration(operations) > MAX_SEQUENCE_DURATION_MS) {
      return { ok: false, error: `A sequence cannot exceed ${MAX_SEQUENCE_DURATION_MS} milliseconds` };
    }
    return { ok: true, operations };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}


module.exports = {
  MAX_ACTION_TEXT,
  MAX_SEQUENCE_STEPS,
  MAX_DELAY_MS,
  MAX_SEQUENCE_DURATION_MS,
  MAX_COMMAND_TIMEOUT_MS,
  KEY_ALIASES,
  SHIFTED_SYMBOLS,
  PUNCTUATION_KEYS,
  EXTENDED_KEYS,
  MODIFIER_KEYS,
  DISPLAY_BRIGHTNESS_ACTIONS,
  isRecord,
  canonicalKeyName,
  displayBrightnessDirection,
  parseKeyCombo,
  parseShortcutToVK,
  boundedDelay,
  normalizeKeyMode,
  createKeyOperation,
  estimateOperationDuration,
  parseSequenceSteps,
};

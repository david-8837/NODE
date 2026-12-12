/**
 * QMK/VIA protocol constants, HID/bridge types, and keycode encoding helpers.
 */

export const VIA_USB_VENDOR_ID = 0xfeed;
export const VIA_USB_PRODUCT_ID = 0x6001;
export const VIA_RAW_USAGE_PAGE = 0xff60;
export const VIA_RAW_USAGE_ID = 0x61;
export const VIA_RAW_REPORT_SIZE = 32;
export const VIA_PROTOCOL_VERSION = 0x000d;

export const VIA_COMMAND = {
  getProtocolVersion: 0x01,
  getKeyboardValue: 0x02,
  getDynamicKeycode: 0x04,
  setDynamicKeycode: 0x05,
  getDynamicLayerCount: 0x11,
  getDynamicEncoder: 0x14,
  setDynamicEncoder: 0x15,
  unhandled: 0xff,
} as const;

export const VIA_KEYBOARD_VALUE = {
  firmwareVersion: 0x04,
} as const;

export const MP_HID_PREFIX = 0xfd;
export const MP_CMD_GET_STATE = 0x01;
export const MP_CMD_SELECT_PROFILE = 0x02;
export const MP_CMD_SAVE_PROFILE = 0x03;
export const MP_CMD_SET_RGB = 0x04;
export const MP_CMD_SELECT_LAYER = 0x05;
export const MP_CMD_BOOTLOADER = 0x06;
export const MP_EVT_LAYER_STATE = 0x10;
export const MP_EVT_HOST_TRIGGER = 0x11;
export const MP_EVT_RGB_STATE = 0x12;
export const MP_EVT_MATRIX_STATE = 0x13;
export const MP_TRIG_BASE = 0x7e00;
export const MP_TRIG_MAX = 0x7e3f;
export const MP_PROF_BASE = 0x7e40;
export const MP_PROF_MAX = 0x7e43;
/** Custom keycode handled by process_record_user: advance one layer, wrapping. */
export const MP_LAYER_CYCLE = 0x7e44;
/** RGB keycodes that drive the firmware's own renderer state (not QMK rgblight). */
export const MP_RGB_TOGG = 0x7e45;
export const MP_RGB_MODE = 0x7e46;
export const MP_RGB_SPDD = 0x7e47;
export const MP_RGB_SPDU = 0x7e48;

export const TRIGGER_SLOT_ORDER = [
  'r1c1', 'r1c2', 'r1c3',
  'r2c1', 'r2c2', 'r2c3',
  'r3c1', 'r3c2', 'r3c3',
  'cw', 'press', 'ccw',
] as const;

export type TriggerSlotId = (typeof TRIGGER_SLOT_ORDER)[number];

export interface HardwareTriggerEvent {
  type: 'hardware_trigger';
  seq: number;
  profileSlot: number;
  layer: number;
  slotIndex: number;
  slotId: TriggerSlotId;
  pressed: boolean;
}

export interface HardwareMatrixEvent {
  type: 'matrix_state';
  seq: number;
  profileSlot: number;
  layer: number;
  slotIndex: number;
  slotId: TriggerSlotId;
  pressed: boolean;
}

export interface DeviceLayerStateEvent {
  type: 'layer_state';
  deviceActiveLayer: number;
  activeProfileSlot: number;
}

/** Emitted when RGB settings are changed on the device (FN keys / encoder). */
export interface DeviceRgbStateEvent {
  type: 'rgb_state';
  rgbConfig: DeviceRgbConfig;
}

export interface LayerRgbColor {
  r: number;
  g: number;
  b: number;
}

export interface DeviceRgbConfig {
  enabled: boolean;
  persist?: boolean;
  layerColors: [LayerRgbColor, LayerRgbColor, LayerRgbColor, LayerRgbColor];
  layerModes?: [number, number, number, number];
  layerSpeeds?: [number, number, number, number];
}

export interface QmkViaStatus {
  state: 'searching' | 'connecting' | 'connected' | 'disconnected' | 'unavailable';
  device?: string;
  fw?: string;
  path?: string;
  error?: string;
  layerCount?: number;
  deviceActiveLayer?: number;
  activeProfileSlot?: number;
  rgbConfig?: DeviceRgbConfig;
  /** Layer the host asked for, echoed back for diagnostics. */
  requestedLayer?: number;
  /** True only when the firmware settled on the requested layer. */
  confirmed?: boolean;
}

export interface ViaAction {
  t?: string;
  k?: string[];
  c?: string;
  op?: string;
  n?: number;
  layer?: number;
  slotIndex?: number;
  mod?: string;
  key?: string;
}

export interface HidCollectionLike {
  usagePage?: number;
  usage?: number;
}

export interface HidInputReportEventLike extends Event {
  device: HidDeviceLike;
  reportId: number;
  data: DataView;
}

export interface HidDeviceLike extends EventTarget {
  vendorId: number;
  productId: number;
  productName?: string;
  opened: boolean;
  collections?: HidCollectionLike[];
  open(): Promise<void>;
  close(): Promise<void>;
  sendReport(reportId: number, data: BufferSource): Promise<void>;
}

export interface HidApiLike extends EventTarget {
  getDevices(): Promise<HidDeviceLike[]>;
  requestDevice(options: {
    filters: Array<{ vendorId: number; productId: number; usagePage: number; usage: number }>;
  }): Promise<HidDeviceLike[]>;
}

export interface PendingReport {
  commandId: number;
  resolve: (data: Uint8Array) => void;
  reject: (error: Error) => void;
}

export interface ViaConfigLayer {
  keys?: Record<string, ViaAction>;
  enc?: Record<string, ViaAction>;
}

export interface ViaConfiguration {
  version: number;
  layers: ViaConfigLayer[];
}

export interface ViaKeymapSnapshotLayer {
  keys: Record<string, number>;
  enc: { ccw: number; cw: number; press: number };
}

/** A read-only VIA keymap snapshot. No profile metadata is stored on-device. */
export interface ViaKeymapSnapshot {
  protocolVersion: number;
  layerCount: number;
  capturedLayerCount: number;
  layers: ViaKeymapSnapshotLayer[];
}

export interface BridgeResult {
  ok: boolean;
  error?: string;
  warnings?: string[];
  layerCount?: number;
  localOnly?: boolean;
  snapshot?: ViaKeymapSnapshot;
  changedMappings?: number;
  /** True only when a local pre-restore keymap snapshot was saved before a restore write. */
  preRestoreBackupSaved?: boolean;
  deviceActiveLayer?: number;
  activeProfileSlot?: number;
  rgbConfig?: DeviceRgbConfig;
  /** Layer the host asked for, echoed back for diagnostics. */
  requestedLayer?: number;
  /** True only when the firmware settled on the requested layer. */
  confirmed?: boolean;
}

export const KEY_SLOTS = [
  ['r1c1', 0, 0], ['r1c2', 0, 1], ['r1c3', 0, 2],
  ['r2c1', 1, 0], ['r2c2', 1, 1], ['r2c3', 1, 2],
  ['r3c1', 2, 0], ['r3c2', 2, 1], ['r3c3', 2, 2],
] as const;

const MODIFIERS: Record<string, { mask: number; keycode: number }> = {
  CONTROL: { mask: 0x01, keycode: 0xe0 },
  SHIFT: { mask: 0x02, keycode: 0xe1 },
  ALT: { mask: 0x04, keycode: 0xe2 },
  GUI: { mask: 0x08, keycode: 0xe3 },
  RIGHT_CONTROL: { mask: 0x10, keycode: 0xe4 },
  RIGHT_SHIFT: { mask: 0x20, keycode: 0xe5 },
  RIGHT_ALT: { mask: 0x40, keycode: 0xe6 },
  RIGHT_GUI: { mask: 0x80, keycode: 0xe7 },
};

const DIGIT_KEYCODES: Record<string, number> = {
  ONE: 0x1e, TWO: 0x1f, THREE: 0x20, FOUR: 0x21, FIVE: 0x22,
  SIX: 0x23, SEVEN: 0x24, EIGHT: 0x25, NINE: 0x26, ZERO: 0x27,
};

const SPECIAL_KEYCODES: Record<string, number> = {
  ENTER: 0x28, RETURN: 0x28, ESCAPE: 0x29, BACKSPACE: 0x2a, TAB: 0x2b,
  SPACEBAR: 0x2c, MINUS: 0x2d, EQUALS: 0x2e, LEFT_BRACKET: 0x2f,
  RIGHT_BRACKET: 0x30, BACKSLASH: 0x31, POUND: 0x32, SEMICOLON: 0x33,
  QUOTE: 0x34, GRAVE_ACCENT: 0x35, COMMA: 0x36, PERIOD: 0x37,
  FORWARD_SLASH: 0x38, CAPS_LOCK: 0x39, PRINT_SCREEN: 0x46,
  SCROLL_LOCK: 0x47, PAUSE: 0x48, INSERT: 0x49, HOME: 0x4a,
  PAGE_UP: 0x4b, DELETE: 0x4c, END: 0x4d, PAGE_DOWN: 0x4e,
  RIGHT_ARROW: 0x4f, LEFT_ARROW: 0x50, DOWN_ARROW: 0x51, UP_ARROW: 0x52,
  KEYPAD_NUMLOCK: 0x53, KEYPAD_SLASH: 0x54, KEYPAD_ASTERISK: 0x55,
  KEYPAD_MINUS: 0x56, KEYPAD_PLUS: 0x57, KEYPAD_ENTER: 0x58,
  KEYPAD_1: 0x59, KEYPAD_2: 0x5a, KEYPAD_3: 0x5b, KEYPAD_4: 0x5c,
  KEYPAD_5: 0x5d, KEYPAD_6: 0x5e, KEYPAD_7: 0x5f, KEYPAD_8: 0x60,
  KEYPAD_9: 0x61, KEYPAD_0: 0x62, KEYPAD_PERIOD: 0x63, KEYPAD_EQUAL: 0x67, KEYPAD_COMMA: 0x85,
  MS_UP: 0x00cd, MS_DOWN: 0x00ce, MS_LEFT: 0x00cf, MS_RIGHT: 0x00d0,
  MS_BTN1: 0x00d1, MS_BTN2: 0x00d2, MS_BTN3: 0x00d3, MS_BTN4: 0x00d4, MS_BTN5: 0x00d5,
  MS_WH_UP: 0x00d9, MS_WH_DOWN: 0x00da, MS_WH_LEFT: 0x00db, MS_WH_RIGHT: 0x00dc,
  'LEFT CLICK': 0x00d1, 'RIGHT CLICK': 0x00d2, 'MIDDLE CLICK': 0x00d3,
  'MOUSE 4': 0x00d4, 'MOUSE 5': 0x00d5,
  'WHEEL UP': 0x00d9, 'WHEEL DOWN': 0x00da, 'WHEEL LEFT': 0x00db, 'WHEEL RIGHT': 0x00dc,
  'MOUSE UP': 0x00cd, 'MOUSE DOWN': 0x00ce, 'MOUSE LEFT': 0x00cf, 'MOUSE RIGHT': 0x00d0,
  'MOUSE ↑': 0x00cd, 'MOUSE ↓': 0x00ce, 'MOUSE ←': 0x00cf, 'MOUSE →': 0x00d0,
};

const MEDIA_KEYCODES: Record<string, number> = {
  SYSTEM_POWER: 0x00a5,
  SYSTEM_SLEEP: 0x00a6,
  MUTE: 0x00a8,
  VOLUME_INCREMENT: 0x00a9,
  VOLUME_DECREMENT: 0x00aa,
  SCAN_NEXT_TRACK: 0x00ab,
  SCAN_PREVIOUS_TRACK: 0x00ac,
  STOP: 0x00ad,
  PLAY_PAUSE: 0x00ae,
  FAST_FORWARD: 0x00bb,
  REWIND: 0x00bc,
  BRIGHTNESS_INCREMENT: 0x00bd,
  BRIGHTNESS_DECREMENT: 0x00be,
};

function basicKeycode(name: string): number | null {
  const key = name.trim().toUpperCase();
  const modifier = MODIFIERS[key];
  if (modifier) return modifier.keycode;

  if (/^[A-Z]$/.test(key)) return key.charCodeAt(0) - 65 + 0x04;
  if (DIGIT_KEYCODES[key] !== undefined) return DIGIT_KEYCODES[key];
  if (/^[1-9]$/.test(key)) return Number(key) - 1 + 0x1e;
  if (key === '0') return 0x27;

  const functionKey = key.match(/^F(\d{1,2})$/);
  if (functionKey) {
    const number = Number(functionKey[1]);
    if (number >= 1 && number <= 12) return 0x3a + number - 1;
    if (number >= 13 && number <= 24) return 0x68 + number - 13;
  }

  const keypadDigit = key.match(/^KEYPAD_([0-9])$/);
  if (keypadDigit) return keypadDigit[1] === '0' ? 0x62 : 0x58 + Number(keypadDigit[1]);

  return SPECIAL_KEYCODES[key] ?? null;
}

export function keycodeForDevice(action: ViaAction | null | undefined, deviceLayerCount: number): number | null {
  if (action?.t === 'layer' && Number.isInteger(action.n) && action.n! >= deviceLayerCount) {
    return null;
  }
  if (action?.t === 'layer_tap' && Number.isInteger(action.layer) && action.layer! >= deviceLayerCount) {
    return null;
  }
  return actionToViaKeycode(action);
}

export function unsupportedActionWarning(
  layer: number,
  location: string,
  action: ViaAction | undefined,
  deviceLayerCount: number
): string {
  if (action?.t === 'layer' && Number.isInteger(action.n) && action.n! >= deviceLayerCount) {
    return `Layer ${layer} ${location}: target layer ${action.n! + 1} is not available on this device; action was not synced`;
  }
  if (action?.t === 'layer_tap' && Number.isInteger(action.layer) && action.layer! >= deviceLayerCount) {
    return `Layer ${layer} ${location}: target layer ${action.layer! + 1} is not available on this device; action was not synced`;
  }
  return `Layer ${layer} ${location}: unsupported action was not synced`;
}

/** Convert the renderer's supported key action to a standard 16-bit QMK keycode. */
export function actionToViaKeycode(action: ViaAction | null | undefined): number | null {
  if (!action || action.t === 'none') return 0; // an explicit empty slot is KC_NO

  if (action.t === 'host_trigger') {
    if (
      !Number.isInteger(action.layer) ||
      action.layer! < 0 ||
      action.layer! > 3 ||
      !Number.isInteger(action.slotIndex) ||
      action.slotIndex! < 0 ||
      action.slotIndex! >= TRIGGER_SLOT_ORDER.length
    ) {
      return null;
    }
    return MP_TRIG_BASE | ((action.layer! & 0x03) << 4) | (action.slotIndex! & 0x0f);
  }

  if (action.t === 'profile') {
    if (!Number.isInteger(action.n) || action.n! < 0 || action.n! > 3) return null;
    return MP_PROF_BASE | (action.n! & 0x03);
  }

  if (action.t === 'mod_tap') {
    const modEntry = action.mod ? MODIFIERS[action.mod.trim().toUpperCase()] : undefined;
    const kc = action.key ? basicKeycode(action.key) : null;
    if (!modEntry || kc === null || kc > 0xff || MODIFIERS[action.key!.trim().toUpperCase()]) {
      return null;
    }
    const leftModifiers = modEntry.mask & 0x0f;
    const rightModifiers = (modEntry.mask >> 4) & 0x0f;
    const qmkModifierBits = rightModifiers ? (0x10 | rightModifiers) : leftModifiers;
    return 0x2000 | ((qmkModifierBits & 0x1f) << 8) | (kc & 0xff);
  }

  if (action.t === 'layer_tap') {
    const kc = action.key ? basicKeycode(action.key) : null;
    if (
      !Number.isInteger(action.layer) ||
      action.layer! < 0 ||
      action.layer! > 15 ||
      kc === null ||
      kc > 0xff ||
      MODIFIERS[action.key!.trim().toUpperCase()]
    ) {
      return null;
    }
    return 0x4000 | ((action.layer! & 0x0f) << 8) | (kc & 0xff);
  }

  if (action.t === 'media') {
    return action.c ? MEDIA_KEYCODES[action.c.toUpperCase()] ?? null : null;
  }

  if (action.t === 'layer') {
    if (action.op === 'next') return MP_LAYER_CYCLE;
    if (!Number.isInteger(action.n) || action.n! < 0 || action.n! > 31) return null;
    if (action.op === 'set') return 0x5200 | action.n!; // TO(layer)
    if (action.op === 'hold') return 0x5220 | action.n!; // MO(layer)
    return null;
  }

  if (action.t !== 'keys' || !Array.isArray(action.k) || action.k.length === 0) return null;

  let modifierMask = 0;
  let baseKeycode: number | null = null;
  for (const value of action.k) {
    const name = String(value).trim().toUpperCase();
    const modifier = MODIFIERS[name];
    if (modifier) {
      modifierMask |= modifier.mask;
      continue;
    }
    const keycode = basicKeycode(name);
    if (keycode === null || baseKeycode !== null) return null;
    baseKeycode = keycode;
  }

  if (baseKeycode === null) {
    return action.k.length === 1 ? basicKeycode(String(action.k[0])) : null;
  }
  if (modifierMask === 0) return baseKeycode;

  const leftModifiers = modifierMask & 0x0f;
  const rightModifiers = (modifierMask >> 4) & 0x0f;
  if (leftModifiers && rightModifiers) return null;
  const qmkModifierBits = rightModifiers ? (0x10 | rightModifiers) : leftModifiers;
  return (qmkModifierBits << 8) | baseKeycode;
}

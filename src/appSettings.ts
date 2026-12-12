import type { AppProfileMappingRule } from './activeWindow';

export const APP_SETTINGS_STORAGE_KEY = 'node-studio.settings.v1';
export const APP_VERSION_FALLBACK = '1.0.0';
export const LATEST_FIRMWARE_RELEASE_API =
  'https://api.github.com/repos/david-8837/NODE/releases/latest';
export const FIRMWARE_BUILD_WORKFLOW_URL =
  'https://github.com/david-8837/NODE/actions/workflows/qmk-build.yml';

export interface MultiActionCalibrationSettings {
  tapDurationMs: number | null;
  doubleTapGapMs: number | null;
  tapAndHoldGapMs: number | null;
  holdDurationMs: number | null;
  tappingTermMs: number;
  holdThresholdMs: number;
}

export const DEFAULT_MULTI_ACTION_CALIBRATION: Readonly<MultiActionCalibrationSettings> = Object.freeze({
  tapDurationMs: null,
  doubleTapGapMs: null,
  tapAndHoldGapMs: null,
  holdDurationMs: null,
  tappingTermMs: 200,
  holdThresholdMs: 280,
});

export interface AppSettings {
  launchAtStartup: boolean;
  startHiddenInTray: boolean;
  allowTerminalSmartActions: boolean;
  allowDeviceNotifications: boolean;
  autoSwitchProfile: boolean;
  appProfileRules: AppProfileMappingRule[];
  autoSwitchFallbackProfile: string;
  autoSwitchFallbackLayer: number;
  cheatSheetGlobalHotkeyEnabled: boolean;
  cheatSheetGlobalHotkey: string;
  rotaryStepMultiplier: number;
  rotaryAcceleration: boolean;
  darkMode: boolean;
  rgbDimOnScreenLock: boolean;
  multiActionCalibration: MultiActionCalibrationSettings;
}

export type AppSettingKey = keyof AppSettings;
export type SupportLinkKey =
  | 'help'
  | 'actions'
  | 'multiActions'
  | 'smartActions'
  | 'contact'
  | 'feedback'
  | 'releaseNotes'
  | 'firmwareBuilds';

export const DEFAULT_APP_SETTINGS: Readonly<AppSettings> = Object.freeze({
  launchAtStartup: false,
  startHiddenInTray: false,
  allowTerminalSmartActions: false,
  allowDeviceNotifications: false,
  autoSwitchProfile: false,
  appProfileRules: Object.freeze([]) as unknown as AppProfileMappingRule[],
  autoSwitchFallbackProfile: '',
  autoSwitchFallbackLayer: -1,
  cheatSheetGlobalHotkeyEnabled: true,
  cheatSheetGlobalHotkey: 'Ctrl+Alt+M',
  rotaryStepMultiplier: 1,
  rotaryAcceleration: true,
  darkMode: false,
  rgbDimOnScreenLock: true,
  multiActionCalibration: DEFAULT_MULTI_ACTION_CALIBRATION,
});

export const WEBSITE_BASE_URL = 'https://david-8837.github.io/NODE';

export const SUPPORT_LINKS: Record<SupportLinkKey, string> = {
  help: `${WEBSITE_BASE_URL}/docs.html`,
  actions: `${WEBSITE_BASE_URL}/actions.html#actions`,
  multiActions: `${WEBSITE_BASE_URL}/actions.html#multi-actions`,
  smartActions: `${WEBSITE_BASE_URL}/actions.html#smart-actions`,
  contact: `${WEBSITE_BASE_URL}/support.html`,
  feedback: `${WEBSITE_BASE_URL}/feedback.html`,
  releaseNotes: `${WEBSITE_BASE_URL}/releases.html`,
  firmwareBuilds: FIRMWARE_BUILD_WORKFLOW_URL,
};

export interface SettingsCapabilities {
  launchAtStartup: boolean;
  firmwareFlash: boolean;
  externalLinks: boolean;
  autoSwitchProfile?: boolean;
}

export interface NativeSettingsResult {
  ok: boolean;
  settings?: AppSettings;
  capabilities?: SettingsCapabilities;
  error?: string;
}

export interface InstalledApplication {
  name: string;
  shortcutPath: string;
}

export interface InstalledApplicationsResult {
  ok: boolean;
  apps: InstalledApplication[];
  error?: string;
}

export interface AppOperationResult {
  ok: boolean;
  cancelled?: boolean;
  message?: string;
  error?: string;
}

export interface NativeActionResult {
  success: boolean;
  message?: string;
  error?: string;
}

export interface SimulationToggleResult {
  ok: boolean;
  enabled: boolean;
  error?: string;
}

export interface FirmwareCheckResult {
  state: 'available' | 'none' | 'error';
  message: string;
  version?: string;
  releaseUrl?: string;
  firmwareUrl?: string;
}

export interface UpdateCheckResult {
  ok: boolean;
  currentVersion: string;
  latestVersion?: string;
  hasUpdate?: boolean;
  releaseName?: string;
  releaseNotes?: string;
  publishedAt?: string;
  downloadUrl?: string;
  assetName?: string | null;
  error?: string;
}

export interface UpdateDownloadProgress {
  percent: number;
  receivedBytes: number;
  totalBytes: number;
}

export interface UpdateInstallResult {
  ok: boolean;
  filePath?: string;
  error?: string;
}

export interface ElectronApi {
  isElectron?: boolean;
  platform?: string;
  getVersion?: () => Promise<string | null>;
  checkForUpdates?: () => Promise<UpdateCheckResult>;
  downloadAndInstallUpdate?: (payload: {
    downloadUrl: string;
    assetName?: string | null;
  }) => Promise<UpdateInstallResult>;
  onUpdateDownloadProgress?: (
    callback: (progress: UpdateDownloadProgress) => void
  ) => (() => void) | void;
  getInstalledApplications?: () => Promise<InstalledApplicationsResult>;
  getAppSettings?: () => Promise<NativeSettingsResult>;
  setAppSetting?: (
    key: AppSettingKey,
    value: boolean | string | number | import('./activeWindow').AppProfileMappingRule[] | MultiActionCalibrationSettings
  ) => Promise<NativeSettingsResult>;
  registerCheatSheetHotkey?: (options: {
    enabled: boolean;
    hotkey?: string;
  }) => Promise<{ ok: boolean; registered?: boolean; error?: string }>;
  openExternal?: (url: string) => Promise<AppOperationResult>;
  flashFirmware?: () => Promise<AppOperationResult>;
  autoFlashFirmware?: (payload: { firmwareUrl: string }) => Promise<AppOperationResult>;
  onSystemRgbIdle?: (callback: (payload: { dimmed: boolean }) => void) => (() => void) | void;
  setSimulationEnabled?: (enabled: boolean) => Promise<SimulationToggleResult>;
  executeSmartAction?: (payload: Record<string, unknown>) => Promise<NativeActionResult>;
  updateCheatSheet?: (snapshot: import('./cheatSheet').CheatSheetSnapshot) => Promise<boolean>;
  commandCheatSheet?: (command: import('./cheatSheet').CheatSheetCommand, token?: string) => Promise<boolean>;
  minimize?: () => Promise<void>;
  maximize?: () => Promise<void>;
  close?: () => Promise<void>;
  hide?: () => Promise<void>;
  isMaximized?: () => Promise<boolean>;
  onHardwareSync?: (callback: () => void) => (() => void) | void;
  onOpenHardwareModal?: (callback: () => void) => (() => void) | void;
  onActiveWindowChanged?: (callback: (info: import('./activeWindow').ActiveWindowInfo) => void) => (() => void) | void;
  onDeviceHotplug?: (callback: (info: { action: string; deviceName?: string }) => void) => (() => void) | void;
  matchProfileForApp?: (
    windowInfo: import('./activeWindow').ActiveWindowInfo,
    profiles: unknown[],
    customRules?: import('./activeWindow').AppProfileMappingRule[]
  ) => Promise<import('./activeWindow').MatchedProfileResult | null>;
  getLegacyProfiles?: () => Promise<any>;
  showNotification?: (payload: { title: string; body?: string }) => Promise<{ ok: boolean; error?: string }>;
}

export interface AppSettingsTools {
  read: () => AppSettings;
  save: (settings: Partial<AppSettings>) => AppSettings | null;
  getDesktop: () => Promise<NativeSettingsResult | null>;
  set: (
    key: AppSettingKey,
    value: boolean | string | number | AppProfileMappingRule[] | MultiActionCalibrationSettings
  ) => Promise<NativeSettingsResult>;
  openSupport: (link: SupportLinkKey | string) => Promise<AppOperationResult>;
  checkFirmware: () => Promise<FirmwareCheckResult>;
  flashFirmware: () => Promise<AppOperationResult>;
  autoFlashFirmware?: (payload: { firmwareUrl: string }) => Promise<AppOperationResult>;
  checkForUpdates?: () => Promise<UpdateCheckResult>;
  downloadAndInstallUpdate?: (payload: {
    downloadUrl: string;
    assetName?: string | null;
  }) => Promise<UpdateInstallResult>;
}

type StorageHost = Pick<Window, 'localStorage'>;
type SettingsHost = Window & typeof globalThis;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function normalizeOptionalMs(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 10 && value <= 2000
    ? Math.round(value)
    : null;
}

export function normalizeMultiActionCalibration(value: unknown): MultiActionCalibrationSettings {
  const raw = isRecord(value) ? value : {};
  const tappingTermMs =
    typeof raw.tappingTermMs === 'number' && Number.isFinite(raw.tappingTermMs)
      ? Math.min(450, Math.max(120, Math.round(raw.tappingTermMs)))
      : DEFAULT_MULTI_ACTION_CALIBRATION.tappingTermMs;
  const minHold = Math.max(220, tappingTermMs + 80);
  const holdThresholdMs =
    typeof raw.holdThresholdMs === 'number' && Number.isFinite(raw.holdThresholdMs)
      ? Math.min(800, Math.max(minHold, Math.round(raw.holdThresholdMs)))
      : Math.max(DEFAULT_MULTI_ACTION_CALIBRATION.holdThresholdMs, minHold);
  return {
    tapDurationMs: normalizeOptionalMs(raw.tapDurationMs),
    doubleTapGapMs: normalizeOptionalMs(raw.doubleTapGapMs),
    tapAndHoldGapMs: normalizeOptionalMs(raw.tapAndHoldGapMs),
    holdDurationMs: normalizeOptionalMs(raw.holdDurationMs),
    tappingTermMs,
    holdThresholdMs,
  };
}

export function normalizeAppSettings(value: unknown): AppSettings {
  const raw = isRecord(value) ? value : {};
  return {
    launchAtStartup: typeof raw.launchAtStartup === 'boolean'
      ? raw.launchAtStartup
      : DEFAULT_APP_SETTINGS.launchAtStartup,
    startHiddenInTray: typeof raw.startHiddenInTray === 'boolean'
      ? raw.startHiddenInTray
      : DEFAULT_APP_SETTINGS.startHiddenInTray,
    allowTerminalSmartActions: typeof raw.allowTerminalSmartActions === 'boolean'
      ? raw.allowTerminalSmartActions
      : DEFAULT_APP_SETTINGS.allowTerminalSmartActions,
    allowDeviceNotifications: typeof raw.allowDeviceNotifications === 'boolean'
      ? raw.allowDeviceNotifications
      : DEFAULT_APP_SETTINGS.allowDeviceNotifications,
    autoSwitchProfile: typeof raw.autoSwitchProfile === 'boolean'
      ? raw.autoSwitchProfile
      : DEFAULT_APP_SETTINGS.autoSwitchProfile,
    appProfileRules: Array.isArray(raw.appProfileRules)
      ? (raw.appProfileRules as AppProfileMappingRule[]).filter(
          (r) => r && typeof r.id === 'string' && typeof r.processPattern === 'string'
        )
      : [],
    autoSwitchFallbackProfile:
      typeof raw.autoSwitchFallbackProfile === 'string'
        ? raw.autoSwitchFallbackProfile
        : DEFAULT_APP_SETTINGS.autoSwitchFallbackProfile,
    autoSwitchFallbackLayer:
      typeof raw.autoSwitchFallbackLayer === 'number' &&
      raw.autoSwitchFallbackLayer >= -1 &&
      raw.autoSwitchFallbackLayer <= 5
        ? Math.round(raw.autoSwitchFallbackLayer)
        : DEFAULT_APP_SETTINGS.autoSwitchFallbackLayer,
    cheatSheetGlobalHotkeyEnabled: typeof raw.cheatSheetGlobalHotkeyEnabled === 'boolean'
      ? raw.cheatSheetGlobalHotkeyEnabled
      : DEFAULT_APP_SETTINGS.cheatSheetGlobalHotkeyEnabled,
    cheatSheetGlobalHotkey: typeof raw.cheatSheetGlobalHotkey === 'string' && raw.cheatSheetGlobalHotkey.trim()
      ? raw.cheatSheetGlobalHotkey.trim()
      : DEFAULT_APP_SETTINGS.cheatSheetGlobalHotkey,
    rotaryStepMultiplier:
      typeof raw.rotaryStepMultiplier === 'number' &&
      raw.rotaryStepMultiplier >= 1 &&
      raw.rotaryStepMultiplier <= 5
        ? Math.round(raw.rotaryStepMultiplier)
        : DEFAULT_APP_SETTINGS.rotaryStepMultiplier,
    rotaryAcceleration:
      typeof raw.rotaryAcceleration === 'boolean'
        ? raw.rotaryAcceleration
        : DEFAULT_APP_SETTINGS.rotaryAcceleration,
    darkMode:
      typeof raw.darkMode === 'boolean'
        ? raw.darkMode
        : DEFAULT_APP_SETTINGS.darkMode,
    rgbDimOnScreenLock:
      typeof raw.rgbDimOnScreenLock === 'boolean'
        ? raw.rgbDimOnScreenLock
        : DEFAULT_APP_SETTINGS.rgbDimOnScreenLock,
    multiActionCalibration: normalizeMultiActionCalibration(raw.multiActionCalibration),
  };
}

export function readAppSettings(host?: StorageHost): AppSettings {
  if (!host) {
    if (typeof window === 'undefined') return { ...DEFAULT_APP_SETTINGS };
    host = window;
  }
  try {
    const serialized = host.localStorage.getItem(APP_SETTINGS_STORAGE_KEY);
    return serialized ? normalizeAppSettings(JSON.parse(serialized)) : { ...DEFAULT_APP_SETTINGS };
  } catch {
    return { ...DEFAULT_APP_SETTINGS };
  }
}

export function saveAppSettings(
  settings: Partial<AppSettings>,
  host?: StorageHost,
): AppSettings | null {
  if (!host) {
    if (typeof window === 'undefined') return null;
    host = window;
  }
  const normalized = normalizeAppSettings(settings);
  try {
    host.localStorage.setItem(APP_SETTINGS_STORAGE_KEY, JSON.stringify(normalized));
    return normalized;
  } catch {
    return null;
  }
}

function supportLinkKey(link: string): SupportLinkKey | null {
  if (Object.hasOwn(SUPPORT_LINKS, link)) return link as SupportLinkKey;
  const labels: Record<string, SupportLinkKey> = {
    'Help & Documentation': 'help',
    'Contact support': 'contact',
    'Give feedback': 'feedback',
    'Release notes': 'releaseNotes',
  };
  return labels[link] ?? null;
}

export async function openSupportLink(
  link: SupportLinkKey | string,
  host?: SettingsHost,
): Promise<AppOperationResult> {
  const browser = host ?? (typeof window === 'undefined' ? undefined : window);
  if (!browser) return { ok: false, error: 'A browser window is unavailable' };

  const key = supportLinkKey(link);
  const url = key ? SUPPORT_LINKS[key] : null;
  if (!url) return { ok: false, error: 'This support link is not configured' };

  try {
    const native = browser.electronAPI?.openExternal;
    if (native) {
      const result = await native(url);
      return result?.ok ? { ok: true } : {
        ok: false,
        error: result?.error || 'The desktop app could not open that link',
      };
    }
    const opened = browser.open(url, '_blank');
    if (!opened) {
      return { ok: false, error: 'The browser blocked the new tab; allow pop-ups and try again' };
    }
    try {
      opened.opener = null;
    } catch {
      // The browser may make opener read-only; the destination is a fixed trusted URL.
    }
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

export async function checkLatestFirmwareRelease(
  fetcher: typeof fetch = fetch,
): Promise<FirmwareCheckResult> {
  let response: Response;
  try {
    response = await fetcher(LATEST_FIRMWARE_RELEASE_API, {
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-store',
    });
  } catch (error) {
    return {
      state: 'error',
      message: `Could not reach GitHub to check firmware releases: ${
        error instanceof Error ? error.message : String(error)
      }`,
    };
  }

  if (response.status === 404) {
    return {
      state: 'none',
      message: 'There is no published firmware release yet. Firmware builds are currently available from the GitHub Actions workflow.',
    };
  }
  if (!response.ok) {
    return {
      state: 'error',
      message: `GitHub firmware check failed (HTTP ${response.status}). Try again later.`,
    };
  }

  let release: unknown;
  try {
    release = await response.json();
  } catch {
    return { state: 'error', message: 'GitHub returned an unreadable firmware release response.' };
  }
  if (!isRecord(release)) {
    return { state: 'error', message: 'GitHub returned an invalid firmware release response.' };
  }

  const version = typeof release.tag_name === 'string'
    ? release.tag_name
    : typeof release.name === 'string'
      ? release.name
      : 'Latest release';
  const releaseUrl = typeof release.html_url === 'string' ? release.html_url : undefined;
  const assets = Array.isArray(release.assets) ? release.assets : [];
  const firmwareAsset = assets.find((asset) =>
    isRecord(asset) && typeof asset.name === 'string' &&
    asset.name.toLowerCase() === 'grid_macro_1_via.uf2'
  );

  if (!isRecord(firmwareAsset)) {
    return {
      state: 'none',
      version,
      releaseUrl,
      message: `Release ${version} does not include a Grid Macro 1 VIA UF2 firmware image.`,
    };
  }

  return {
    state: 'available',
    version,
    releaseUrl,
    firmwareUrl: typeof firmwareAsset.browser_download_url === 'string'
      ? firmwareAsset.browser_download_url
      : releaseUrl,
    message: `Firmware ${version} is published. This app cannot compare release tags with the device's VIA build ID automatically; flash the matching RP2040 UF2 manually.`,
  };
}

export function createAppSettingsTools(host?: SettingsHost): AppSettingsTools {
  const requireHost = (): SettingsHost => {
    if (host) return host;
    if (typeof window === 'undefined') throw new Error('Settings tools need a browser window');
    return window;
  };

  return {
    read: () => readAppSettings(requireHost()),
    save: (settings) => saveAppSettings(settings, requireHost()),
    getDesktop: async () => {
      const browser = requireHost();
      const getSettings = browser.electronAPI?.getAppSettings;
      if (!getSettings) return null;
      try {
        const result = await getSettings();
        if (result?.ok && result.settings) {
          const settings = saveAppSettings(result.settings, browser);
          return { ...result, settings: settings ?? normalizeAppSettings(result.settings) };
        }
        return result;
      } catch (error) {
        return {
          ok: false,
          error: error instanceof Error ? error.message : String(error),
        };
      }
    },
    set: async (key, value) => {
      const browser = requireHost();
      if (key === 'allowDeviceNotifications' && value) {
        const isDesktop = Boolean(browser.electronAPI?.isElectron);
        const notifications = browser.Notification;
        if (notifications) {
          let permission = notifications.permission;
          if (permission === 'default' || (isDesktop && permission !== 'granted')) {
            try {
              permission = await notifications.requestPermission();
            } catch {
              permission = 'denied';
            }
          }
          if (permission !== 'granted' && !isDesktop) {
            return {
              ok: false,
              error: permission === 'denied'
                ? 'Notifications are blocked by the browser or operating system'
                : 'Notification permission was not granted',
            };
          }
        } else if (!isDesktop) {
          return { ok: false, error: 'This browser does not support device notifications' };
        }
      }

      const nativeUpdate = browser.electronAPI?.setAppSetting;
      if (nativeUpdate) {
        try {
          const result = await nativeUpdate(key, value);
          if (!result?.ok || !result.settings) return result;
          const settings = saveAppSettings(result.settings, browser);
          return { ...result, settings: settings ?? normalizeAppSettings(result.settings) };
        } catch (error) {
          return {
            ok: false,
            error: error instanceof Error ? error.message : String(error),
          };
        }
      }

      if (key === 'launchAtStartup') {
        return {
          ok: false,
          error: 'Launch at startup is only available in the installed desktop app',
        };
      }
      const settings = saveAppSettings({ ...readAppSettings(browser), [key]: value }, browser);
      if (!settings) {
        return { ok: false, error: 'Could not save this preference in browser storage' };
      }
      return { ok: true, settings };
    },
    openSupport: (link) => openSupportLink(link, requireHost()),
    checkFirmware: async () => {
      const browser = requireHost();
      if (typeof browser.fetch !== 'function') {
        return { state: 'error', message: 'This environment cannot check GitHub firmware releases.' };
      }
      return checkLatestFirmwareRelease(browser.fetch.bind(browser));
    },
    flashFirmware: async () => {
      const browser = requireHost();
      const flash = browser.electronAPI?.flashFirmware;
      if (!flash) {
        return {
          ok: false,
          error: 'Firmware flashing requires the installed desktop app and an RP2040 in BOOTSEL mode',
        };
      }
      try {
        return await flash();
      } catch (error) {
        return {
          ok: false,
          error: error instanceof Error ? error.message : String(error),
        };
      }
    },
    autoFlashFirmware: async (payload) => {
      const browser = requireHost();
      const autoFlash = browser.electronAPI?.autoFlashFirmware;
      if (!autoFlash) {
        return {
          ok: false,
          error: 'One-click firmware flashing is only available in the installed desktop app',
        };
      }
      try {
        return await autoFlash(payload);
      } catch (error) {
        return {
          ok: false,
          error: error instanceof Error ? error.message : String(error),
        };
      }
    },
    checkForUpdates: async () => {
      const browser = requireHost();
      const check = browser.electronAPI?.checkForUpdates;
      if (check) {
        return await check();
      }
      return {
        ok: false,
        currentVersion: '1.1.15',
        error: 'Update checking is only available in the desktop application',
      };
    },
    downloadAndInstallUpdate: async (payload) => {
      const browser = requireHost();
      const installFn = browser.electronAPI?.downloadAndInstallUpdate;
      if (installFn) {
        return await installFn(payload);
      }
      return {
        ok: false,
        error: 'In-app update installation is only available in the desktop application',
      };
    },
  };
}

declare global {
  interface Window {
    electronAPI?: ElectronApi;
    nodeStudioAppSettings?: AppSettingsTools;
  }
}

if (typeof window !== 'undefined' && !window.nodeStudioAppSettings) {
  window.nodeStudioAppSettings = createAppSettingsTools(window);
}

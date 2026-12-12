const fs = require('fs');
const path = require('path');

const DEFAULT_APP_SETTINGS = Object.freeze({
  launchAtStartup: false,
  startHiddenInTray: false,
  allowTerminalSmartActions: false,
  allowDeviceNotifications: false,
  autoSwitchProfile: false,
  appProfileRules: [],
  autoSwitchFallbackProfile: '',
  autoSwitchFallbackLayer: -1,
  cheatSheetGlobalHotkeyEnabled: true,
  cheatSheetGlobalHotkey: 'Ctrl+Alt+M',
  rotaryStepMultiplier: 1,
  rotaryAcceleration: true,
  darkMode: false,
  rgbDimOnScreenLock: true,
  multiActionCalibration: Object.freeze({
    tapDurationMs: null,
    doubleTapGapMs: null,
    tapAndHoldGapMs: null,
    holdDurationMs: null,
    tappingTermMs: 200,
    holdThresholdMs: 280,
  }),
});

const APP_SETTING_KEYS = new Set(Object.keys(DEFAULT_APP_SETTINGS));

function createAppSettingsStore({ app, dialog, shell }) {
  function getAppSettingsPath() {
    return path.join(app.getPath('userData'), 'settings.v1.json');
  }

  function readStoredAppSettings() {
    const settings = { ...DEFAULT_APP_SETTINGS };
    try {
      const stored = JSON.parse(fs.readFileSync(getAppSettingsPath(), 'utf8'));
      if (stored && typeof stored === 'object' && !Array.isArray(stored)) {
        for (const key of [
          'launchAtStartup',
          'startHiddenInTray',
          'allowTerminalSmartActions',
          'allowDeviceNotifications',
          'autoSwitchProfile',
          'cheatSheetGlobalHotkeyEnabled',
          'rotaryAcceleration',
          'darkMode',
          'rgbDimOnScreenLock',
        ]) {
          if (typeof stored[key] === 'boolean') settings[key] = stored[key];
        }
        if (typeof stored.cheatSheetGlobalHotkey === 'string' && stored.cheatSheetGlobalHotkey.trim()) {
          settings.cheatSheetGlobalHotkey = stored.cheatSheetGlobalHotkey.trim();
        }
        if (
          typeof stored.rotaryStepMultiplier === 'number' &&
          stored.rotaryStepMultiplier >= 1 &&
          stored.rotaryStepMultiplier <= 5
        ) {
          settings.rotaryStepMultiplier = Math.round(stored.rotaryStepMultiplier);
        }
        if (Array.isArray(stored.appProfileRules)) {
          settings.appProfileRules = stored.appProfileRules;
        }
        if (typeof stored.autoSwitchFallbackProfile === 'string') {
          settings.autoSwitchFallbackProfile = stored.autoSwitchFallbackProfile;
        }
        if (
          typeof stored.autoSwitchFallbackLayer === 'number' &&
          stored.autoSwitchFallbackLayer >= -1 &&
          stored.autoSwitchFallbackLayer <= 5
        ) {
          settings.autoSwitchFallbackLayer = Math.round(stored.autoSwitchFallbackLayer);
        }
        if (stored.multiActionCalibration && typeof stored.multiActionCalibration === 'object' && !Array.isArray(stored.multiActionCalibration)) {
          const cal = stored.multiActionCalibration;
          const normOpt = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 10 && v <= 2000 ? Math.round(v) : null);
          const tappingTermMs = typeof cal.tappingTermMs === 'number' && Number.isFinite(cal.tappingTermMs)
            ? Math.min(450, Math.max(120, Math.round(cal.tappingTermMs)))
            : 200;
          const minHold = Math.max(220, tappingTermMs + 80);
          const holdThresholdMs = typeof cal.holdThresholdMs === 'number' && Number.isFinite(cal.holdThresholdMs)
            ? Math.min(800, Math.max(minHold, Math.round(cal.holdThresholdMs)))
            : Math.max(280, minHold);
          settings.multiActionCalibration = {
            tapDurationMs: normOpt(cal.tapDurationMs),
            doubleTapGapMs: normOpt(cal.doubleTapGapMs),
            tapAndHoldGapMs: normOpt(cal.tapAndHoldGapMs),
            holdDurationMs: normOpt(cal.holdDurationMs),
            tappingTermMs,
            holdThresholdMs,
          };
        }
      }
    } catch {}
    return settings;
  }

  function getSettingsCapabilities() {
    return {
      launchAtStartup: Boolean(
        app.isPackaged &&
          (process.platform === 'win32' || process.platform === 'darwin') &&
          typeof app.setLoginItemSettings === 'function' &&
          typeof app.getLoginItemSettings === 'function'
      ),
      firmwareFlash: typeof dialog.showOpenDialog === 'function',
      externalLinks: typeof shell.openExternal === 'function',
      autoSwitchProfile: process.platform === 'win32',
    };
  }

  function getNativeAppSettings() {
    const capabilities = getSettingsCapabilities();
    const stored = readStoredAppSettings();
    let launchAtStartup = Boolean(stored.launchAtStartup);
    if (capabilities.launchAtStartup) {
      try {
        const loginSettings = app.getLoginItemSettings({
          path: process.execPath,
          args: stored.startHiddenInTray ? ['--hidden'] : [],
        });
        if (typeof loginSettings?.openAtLogin === 'boolean' && loginSettings.openAtLogin) {
          launchAtStartup = true;
        }
      } catch {}
    }
    const effectiveStartHidden = launchAtStartup && Boolean(stored.startHiddenInTray);
    return {
      ok: true,
      settings: {
        ...stored,
        launchAtStartup,
        startHiddenInTray: effectiveStartHidden,
      },
      capabilities,
    };
  }

  function writeStoredAppSettings(settings) {
    const pathToSettings = getAppSettingsPath();
    fs.mkdirSync(path.dirname(pathToSettings), { recursive: true });
    fs.writeFileSync(pathToSettings, JSON.stringify(settings, null, 2), { mode: 0o600 });
  }

  function setWindowsStartupShortcut(enabled, startHidden = true) {
    if (process.platform !== 'win32' || !app.isPackaged) return;
    try {
      const startupFolder = path.join(
        process.env.APPDATA || '',
        'Microsoft',
        'Windows',
        'Start Menu',
        'Programs',
        'Startup'
      );
      const shortcutPath = path.join(startupFolder, 'NODE studio.lnk');
      if (enabled) {
        if (fs.existsSync(process.execPath)) {
          const { exec } = require('child_process');
          const escapedShortcut = shortcutPath.replace(/'/g, "''");
          const escapedTarget = process.execPath.replace(/'/g, "''");
          const escapedDir = path.dirname(process.execPath).replace(/'/g, "''");
          const argsScript = startHidden ? "$s.Arguments = '--hidden';" : "$s.Arguments = '';";
          const psScript = `$w = New-Object -ComObject WScript.Shell; $s = $w.CreateShortcut('${escapedShortcut}'); $s.TargetPath = '${escapedTarget}'; ${argsScript} $s.WorkingDirectory = '${escapedDir}'; $s.Description = 'NODE studio'; $s.Save();`;
          exec(`powershell -NoProfile -NonInteractive -Command "${psScript}"`, () => {});
        }
      } else if (fs.existsSync(shortcutPath)) {
        try {
          fs.unlinkSync(shortcutPath);
        } catch {}
      }
    } catch {}
  }

  return {
    DEFAULT_APP_SETTINGS,
    APP_SETTING_KEYS,
    getAppSettingsPath,
    readStoredAppSettings,
    getSettingsCapabilities,
    getNativeAppSettings,
    writeStoredAppSettings,
    setWindowsStartupShortcut,
  };
}

module.exports = {
  DEFAULT_APP_SETTINGS,
  APP_SETTING_KEYS,
  createAppSettingsStore,
};

const fs = require('fs');
const path = require('path');

function registerIpcHandlers({
  app,
  dialog,
  ipcMain,
  Notification,
  shell,
  validateRp2040Uf2,
  desktopActionExecutor,
  listInstalledApplications,
  checkForAppUpdates,
  downloadUpdateInstaller,
  downloadFirmwareUf2,
  matchProfileForApplication,
  isTrustedRenderer,
  getRendererTrustDiagnostics,
  isAllowedExternalUrl,
  APP_SETTING_KEYS,
  readStoredAppSettings,
  getSettingsCapabilities,
  getNativeAppSettings,
  writeStoredAppSettings,
  setWindowsStartupShortcut,
  updateCheatSheetGlobalHotkey,
  getCurrentCheatSheetHotkey,
  getMainWindow,
  isPersistenceSmokeTest,
  setIsQuitting,
}) {
  ipcMain.handle('register-cheatsheet-hotkey', (event, options) => {
    if (!isTrustedRenderer(event)) return { ok: false, error: 'Untrusted renderer' };
    const settings = readStoredAppSettings();
    if (options && typeof options.enabled === 'boolean') {
      settings.cheatSheetGlobalHotkeyEnabled = options.enabled;
    }
    if (options && typeof options.hotkey === 'string' && options.hotkey.trim()) {
      settings.cheatSheetGlobalHotkey = options.hotkey.trim();
    }
    writeStoredAppSettings(settings);
    updateCheatSheetGlobalHotkey(settings);
    return { ok: true, registered: Boolean(getCurrentCheatSheetHotkey()) };
  });
  
  ipcMain.handle('match-profile-for-app', (event, windowInfo, profiles, customRules) => {
    if (!isTrustedRenderer(event)) return null;
    return matchProfileForApplication(windowInfo, profiles, customRules);
  });
  
  ipcMain.handle('get-legacy-profiles', (event) => {
    if (!isTrustedRenderer(event)) return null;
    try {
      const userData = app.getPath('userData');
      const appData = app.getPath('appData');
      const candidates = [
        path.join(userData, 'profiles.json'),
        path.join(appData, 'NODE', 'profiles.json'),
        path.join(appData, 'node-grid-macro-1', 'profiles.json'),
        path.join(appData, 'NØDE Grid Macro 1 Studio', 'profiles.json'),
      ];
      for (const file of candidates) {
        if (fs.existsSync(file)) {
          const text = fs.readFileSync(file, 'utf8');
          const parsed = JSON.parse(text);
          if (parsed && Array.isArray(parsed.profiles)) {
            return parsed;
          }
        }
      }
    } catch {}
    return null;
  });
  
  // IPC Handlers for Native Windows Control
  ipcMain.handle('window-minimize', (event) => {
    if (isTrustedRenderer(event) && getMainWindow()) getMainWindow().minimize();
  });
  
  ipcMain.handle('window-maximize', (event) => {
    if (!isTrustedRenderer(event) || !getMainWindow()) return;
    if (getMainWindow().isMaximized()) {
      getMainWindow().unmaximize();
    } else {
      getMainWindow().maximize();
    }
  });
  
  ipcMain.handle('window-close', (event) => {
    if (isTrustedRenderer(event) && getMainWindow()) getMainWindow().close();
  });
  
  ipcMain.handle('window-hide', (event) => {
    if (isTrustedRenderer(event) && getMainWindow()) getMainWindow().hide();
  });
  
  ipcMain.handle('window-is-maximized', (event) => {
    return isTrustedRenderer(event) && getMainWindow() ? getMainWindow().isMaximized() : false;
  });
  
  ipcMain.handle('get-app-version', (event) => {
    return isTrustedRenderer(event) ? app.getVersion() : null;
  });
  
  ipcMain.handle('check-for-updates', async (event) => {
    if (!isTrustedRenderer(event)) {
      return { ok: false, error: 'Untrusted renderer' };
    }
    return checkForAppUpdates();
  });
  
  let activeUpdateDownload = false;
  
  ipcMain.handle('download-and-install-update', async (event, payload) => {
    if (!isTrustedRenderer(event)) {
      return { ok: false, error: 'Untrusted renderer' };
    }
    if (activeUpdateDownload) {
      return { ok: false, error: 'An update download is already in progress' };
    }
    const downloadUrl = typeof payload?.downloadUrl === 'string' ? payload.downloadUrl : '';
    const assetName = typeof payload?.assetName === 'string' ? payload.assetName : undefined;
    if (!downloadUrl) {
      return { ok: false, error: 'Missing installer download URL' };
    }
    if (process.platform !== 'win32') {
      return { ok: false, error: 'In-app installer launch is only supported on Windows' };
    }
  
    activeUpdateDownload = true;
    try {
      const result = await downloadUpdateInstaller({
        url: downloadUrl,
        fileName: assetName,
        destDir: app.getPath('temp'),
        onProgress: (progress) => {
          if (!event.sender.isDestroyed()) {
            event.sender.send('app-update-progress', progress);
          }
        },
      });
      if (!result.ok || !result.filePath) {
        return { ok: false, error: result.error || 'Download failed' };
      }
  
      const { spawn } = require('node:child_process');
      const launched = await new Promise((resolveLaunch) => {
        const child = spawn(result.filePath, [], {
          detached: true,
          stdio: 'ignore',
        });
        child.once('spawn', () => {
          child.unref();
          resolveLaunch({ ok: true });
        });
        child.once('error', (err) => {
          resolveLaunch({ ok: false, error: err instanceof Error ? err.message : String(err) });
        });
      });
  
      if (!launched.ok) {
        return { ok: false, error: launched.error || 'Failed to launch installer' };
      }
  
      setIsQuitting(true);
      setTimeout(() => {
        app.quit();
      }, 350);
  
      return { ok: true, filePath: result.filePath };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      };
    } finally {
      activeUpdateDownload = false;
    }
  });
  
  ipcMain.handle('list-installed-applications', async (event) => {
    if (!isTrustedRenderer(event)) {
      return { ok: false, apps: [], error: 'Untrusted renderer' };
    }
  
    try {
      return await listInstalledApplications({
        platform: process.platform,
        env: process.env,
        fsModule: fs,
        readShortcutLink: (shortcutPath) => shell.readShortcutLink(shortcutPath),
        excludedExecutables: [app.getPath('exe')],
      });
    } catch (error) {
      return {
        ok: false,
        apps: [],
        error: error instanceof Error ? error.message : String(error),
      };
    }
  });
  
  ipcMain.handle('get-app-settings', (event) => {
    if (!isTrustedRenderer(event)) return { ok: false, error: 'Untrusted renderer' };
    try {
      return getNativeAppSettings();
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : String(error) };
    }
  });
  
  ipcMain.handle('set-app-setting', (event, key, value) => {
    if (!isTrustedRenderer(event)) {
      return {
        ok: false,
        error: 'Untrusted renderer',
        ...(isPersistenceSmokeTest() ? { diagnostics: getRendererTrustDiagnostics(event) } : {}),
      };
    }
    if (!APP_SETTING_KEYS.has(key)) {
      return { ok: false, error: 'Invalid app setting' };
    }
    if (key === 'appProfileRules') {
      if (!Array.isArray(value)) return { ok: false, error: 'Invalid rules array' };
    } else if (key === 'autoSwitchFallbackProfile') {
      if (typeof value !== 'string') return { ok: false, error: 'Invalid fallback profile' };
    } else if (key === 'autoSwitchFallbackLayer') {
      if (typeof value !== 'number' || value < -1 || value > 5) {
        return { ok: false, error: 'Invalid fallback layer' };
      }
    } else if (key === 'cheatSheetGlobalHotkey') {
      if (typeof value !== 'string' || !value.trim()) return { ok: false, error: 'Invalid hotkey string' };
    } else if (key === 'rotaryStepMultiplier') {
      if (typeof value !== 'number' || value < 1 || value > 5) return { ok: false, error: 'Invalid rotary multiplier' };
    } else if (key === 'multiActionCalibration') {
      if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return { ok: false, error: 'Invalid calibration payload' };
      }
    } else if (typeof value !== 'boolean') {
      return { ok: false, error: 'Invalid app setting' };
    }
  
    try {
      if (key === 'launchAtStartup') {
        if (!getSettingsCapabilities().launchAtStartup) {
          return { ok: false, error: 'Launch at startup is only supported by an installed Windows or macOS app' };
        }
        const stored = readStoredAppSettings();
        const nextStartHidden = value ? Boolean(stored.startHiddenInTray) : false;
        const startupArgs = nextStartHidden ? ['--hidden'] : [];
        try {
          app.setLoginItemSettings({ openAtLogin: value, path: process.execPath, args: startupArgs }); // args: ['--hidden']
        } catch {}
        setWindowsStartupShortcut(value, nextStartHidden);
        const settings = { ...stored, launchAtStartup: value, startHiddenInTray: nextStartHidden };
        writeStoredAppSettings(settings);
        return getNativeAppSettings();
      }
  
      if (key === 'startHiddenInTray') {
        const stored = readStoredAppSettings();
        if (value && !stored.launchAtStartup) {
          return { ok: false, error: 'Start at login must be enabled first to configure hidden startup' };
        }
        const settings = { ...stored, [key]: value };
        writeStoredAppSettings(settings);
        if (stored.launchAtStartup && getSettingsCapabilities().launchAtStartup) {
          const startupArgs = value ? ['--hidden'] : [];
          try {
            app.setLoginItemSettings({ openAtLogin: true, path: process.execPath, args: startupArgs });
          } catch {}
          setWindowsStartupShortcut(true, value);
        }
        return getNativeAppSettings();
      }
  
      const settings = { ...readStoredAppSettings(), [key]: value };
      writeStoredAppSettings(settings);
      if (key === 'cheatSheetGlobalHotkeyEnabled' || key === 'cheatSheetGlobalHotkey') {
        updateCheatSheetGlobalHotkey(settings);
      }
      return getNativeAppSettings();
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : String(error) };
    }
  });
  
  ipcMain.handle('open-external-url', async (event, rawUrl) => {
    if (!isTrustedRenderer(event)) return { ok: false, error: 'Untrusted renderer' };
    if (!isAllowedExternalUrl(rawUrl)) {
      return { ok: false, error: 'Only trusted HTTPS GitHub links can be opened from Settings' };
    }
    try {
      await shell.openExternal(new URL(rawUrl).href);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : String(error) };
    }
  });
  
  ipcMain.handle('flash-uf2', async (event) => {
    if (!isTrustedRenderer(event)) return { ok: false, error: 'Untrusted renderer' };
    if (!getMainWindow() || !getSettingsCapabilities().firmwareFlash) {
      return { ok: false, error: 'Firmware flashing is unavailable in this desktop environment' };
    }
  
    try {
      const firmwareSelection = await dialog.showOpenDialog(getMainWindow(), {
        title: 'Choose Grid Macro 1 RP2040 firmware',
        properties: ['openFile'],
        filters: [{ name: 'RP2040 UF2 firmware', extensions: ['uf2'] }],
      });
      if (firmwareSelection.canceled || firmwareSelection.filePaths.length !== 1) {
        return { ok: false, cancelled: true };
      }
  
      const firmwarePath = firmwareSelection.filePaths[0];
      if (path.extname(firmwarePath).toLowerCase() !== '.uf2') {
        return { ok: false, error: 'Choose a .uf2 firmware file' };
      }
      const firmware = await fs.promises.readFile(firmwarePath);
      const validation = validateRp2040Uf2(firmware);
      if (!validation.ok) return validation;
  
      const bootloaderSelection = await dialog.showOpenDialog(getMainWindow(), {
        title: 'Choose INFO_UF2.TXT on the mounted RPI-RP2 bootloader drive',
        properties: ['openFile'],
        filters: [{ name: 'RP2040 bootloader marker', extensions: ['txt'] }],
      });
      if (bootloaderSelection.canceled || bootloaderSelection.filePaths.length !== 1) {
        return { ok: false, cancelled: true };
      }
  
      const markerPath = bootloaderSelection.filePaths[0];
      if (path.basename(markerPath).toLowerCase() !== 'info_uf2.txt') {
        return { ok: false, error: 'Select INFO_UF2.TXT from the mounted RPI-RP2 drive' };
      }
      const marker = await fs.promises.readFile(markerPath, 'utf8');
      if (!/\bRPI-RP2\b/i.test(marker)) {
        return { ok: false, error: 'That bootloader marker does not identify the RPI-RP2 drive' };
      }
  
      const destination = path.join(path.dirname(markerPath), 'firmware.uf2');
      try {
        await fs.promises.writeFile(destination, firmware, { flag: 'wx' });
      } catch (error) {
        if (error && error.code === 'EEXIST') {
          return {
            ok: false,
            error: 'A firmware.uf2 file is already on that drive. Eject it, re-enter BOOTSEL mode, and try again.',
          };
        }
        throw error;
      }
  
      return {
        ok: true,
        message: 'Firmware copied to the RPI-RP2 bootloader drive. The board should flash and reboot automatically; reconnect it after it returns to normal mode.',
      };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : String(error) };
    }
  });
  
  async function findRp2040BootselDrive() {
    const candidates = [];
    if (process.platform === 'win32') {
      for (let code = 68; code <= 90; code++) {
        candidates.push(`${String.fromCharCode(code)}:\\`);
      }
    } else if (process.platform === 'darwin') {
      candidates.push('/Volumes/RPI-RP2');
    } else {
      const user = process.env.USER || '';
      if (user) {
        candidates.push(`/media/${user}/RPI-RP2`, `/run/media/${user}/RPI-RP2`);
      }
    }
  
    for (const rootDir of candidates) {
      try {
        const markerPath = path.join(rootDir, 'INFO_UF2.TXT');
        if (!fs.existsSync(markerPath)) continue;
        const marker = await fs.promises.readFile(markerPath, 'utf8');
        if (/\bRPI-RP2\b/i.test(marker)) {
          return rootDir;
        }
      } catch {
        // Ignore unreadable or unmounted drives
      }
    }
    return null;
  }
  
  ipcMain.handle('auto-flash-firmware', async (event, payload) => {
    if (!isTrustedRenderer(event)) return { ok: false, error: 'Untrusted renderer' };
    const firmwareUrl = typeof payload?.firmwareUrl === 'string' ? payload.firmwareUrl : '';
    if (!firmwareUrl) {
      return { ok: false, error: 'Missing firmware UF2 download URL' };
    }
  
    try {
      const download = await downloadFirmwareUf2({ url: firmwareUrl });
      if (!download.ok || !download.buffer) {
        return { ok: false, error: download.error || 'Could not download firmware UF2' };
      }
      const validation = validateRp2040Uf2(download.buffer);
      if (!validation.ok) return validation;
  
      let drivePath = null;
      const deadline = Date.now() + 15000;
      while (Date.now() < deadline) {
        drivePath = await findRp2040BootselDrive();
        if (drivePath) break;
        await new Promise((r) => setTimeout(r, 500));
      }
  
      if (!drivePath) {
        return {
          ok: false,
          error: 'Timed out waiting for the RPI-RP2 bootloader drive. Hold BOOTSEL while plugging in USB, then try again.',
        };
      }
  
      const destination = path.join(drivePath, 'firmware.uf2');
      await fs.promises.writeFile(destination, download.buffer, { flag: 'wx' });
      return {
        ok: true,
        message: 'Firmware flashed automatically to RPI-RP2. Your Grid Macro 1 is rebooting and will auto-reconnect.',
      };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : String(error) };
    }
  });
  
  ipcMain.handle('show-notification', async (event, payload) => {
    if (!isTrustedRenderer(event)) {
      return { ok: false, error: 'Untrusted renderer' };
    }
    if (!Notification.isSupported()) {
      return { ok: false, error: 'Desktop notifications are not supported on this system' };
    }
    try {
      const title = typeof payload?.title === 'string' ? payload.title : 'NODE Studio';
      const body = typeof payload?.body === 'string' ? payload.body : '';
      const candidates = [
        path.join(__dirname, '../public/favicon.ico'),
        path.join(process.resourcesPath || '', 'app.asar/public/favicon.ico'),
        path.join(__dirname, 'public/favicon.ico'),
      ];
      let iconPath = candidates[0];
      for (const c of candidates) {
        if (fs.existsSync(c)) {
          iconPath = c;
          break;
        }
      }
      const notif = new Notification({
        title,
        body,
        icon: iconPath,
      });
      notif.show();
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  });
  
  ipcMain.handle('set-simulation-enabled', async (event, enabled) => {
    if (!isTrustedRenderer(event)) {
      return { ok: false, enabled: false, error: 'Untrusted renderer' };
    }
    if (typeof enabled !== 'boolean') {
      return { ok: false, enabled: false, error: 'Simulation state must be a boolean' };
    }
  
    try {
      const result = await desktopActionExecutor.setSimulationEnabled(enabled);
      return { ok: result.success, enabled: result.enabled, error: result.error };
    } catch (error) {
      return {
        ok: false,
        enabled: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  });
  
  ipcMain.handle('execute-smart-action', async (event, payload) => {
    if (!isTrustedRenderer(event)) return { success: false, error: 'Untrusted renderer' };
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return { success: false, error: 'Invalid action payload' };
    }
  
    try {
      return await desktopActionExecutor.execute(payload, {
        // Settings are read in the main process; the renderer cannot grant itself
        // terminal-command permission by setting a request field.
        allowTerminal: readStoredAppSettings().allowTerminalSmartActions === true,
        commandConsent: payload.commandConsent === true,
        hardwareTrigger: payload.hardwareTrigger === true,
      });
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : String(error) };
    }
  });
  
}

module.exports = { registerIpcHandlers };

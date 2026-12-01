// electron/main.cjs - NODE studio Desktop Application Entry Point for Windows
const { app, BrowserWindow, dialog, globalShortcut, ipcMain, Menu, nativeImage, Notification, powerMonitor, screen, shell, Tray } = require('electron');
const path = require('path');
const { fileURLToPath, pathToFileURL } = require('url');
const { validateRp2040Uf2 } = require('./uf2Validator.cjs');
const { createDesktopActionExecutor } = require('./desktopExecution.cjs');
const { listAllInstalledApplications } = require('./installedApplications.cjs');
const { migrateLegacyUserData } = require('./userDataMigration.cjs');
const { createCheatSheetController } = require('./cheatSheet.cjs');
const { checkForAppUpdates, downloadUpdateInstaller, downloadFirmwareUf2 } = require('./updater.cjs');
const { createActiveWindowTracker, matchProfileForApplication } = require('./activeWindowTracker.cjs');
const { createAppSettingsStore } = require('./appSettingsStore.cjs');
const { createSmokeTestController } = require('./smokeTests.cjs');
const { createSystemTray: createAppSystemTray } = require('./tray.cjs');
const cheatSheet = createCheatSheetController({ BrowserWindow, screen });

const {
  APP_SETTING_KEYS,
  getAppSettingsPath,
  readStoredAppSettings,
  getSettingsCapabilities,
  getNativeAppSettings,
  writeStoredAppSettings,
  setWindowsStartupShortcut,
} = createAppSettingsStore({ app, dialog, shell });

const desktopActionExecutor = createDesktopActionExecutor({
  openExternal: (url) => shell.openExternal(url),
  openApplicationShortcut: async (shortcutPath) => {
    try {
      if (typeof shortcutPath === 'string' && /^shell:AppsFolder\\/i.test(shortcutPath)) {
        const { execFile } = require('node:child_process');
        await new Promise((resolve, reject) => {
          execFile('explorer.exe', [shortcutPath], { windowsHide: false }, (err) => {
            if (err) reject(err);
            else resolve();
          });
        });
        return { success: true, message: 'Started application' };
      }
      const error = await shell.openPath(shortcutPath);
      return error
        ? { success: false, error }
        : { success: true, message: `Started ${path.basename(shortcutPath, path.extname(shortcutPath))}` };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : String(error) };
    }
  },
});
let mainWindow = null;
let activeWindowTracker = null;
let appTray = null;
let completingQuit = false;
let isQuitting = false;

// Unpackaged Electron is development. Never let a user-level NODE_ENV value make
// an installed app load a local development server instead of its bundled UI.
const isDev = !app.isPackaged;
const DEFAULT_DEV_SERVER_URL = 'http://localhost:5173/';

function isPersistenceSmokeTest() {
  return app.isPackaged &&
    app.commandLine.hasSwitch('persistence-smoke-test') &&
    process.env.NODE_GRID_PERSISTENCE_SMOKE === '1';
}

function isVisualSmokeTest() {
  return app.isPackaged && app.commandLine.hasSwitch('visual-smoke-test');
}

function isAutoStartHidden() {
  if (isPersistenceSmokeTest()) return true;
  if (isVisualSmokeTest()) return false;
  if (process.argv.includes('--hidden') || app.commandLine.hasSwitch('hidden')) {
    return true;
  }
  const stored = readStoredAppSettings();
  if (stored.startHiddenInTray) {
    return true;
  }
  try {
    const loginItemSettings = app.getLoginItemSettings?.();
    if (loginItemSettings?.wasOpenedAtLogin || loginItemSettings?.wasOpenedAsHidden) {
      return Boolean(stored.startHiddenInTray);
    }
  } catch {}
  return false;
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock && !isPersistenceSmokeTest() && !isVisualSmokeTest()) {
  app.quit();
} else {
  app.on('second-instance', (_event, commandLine) => {
    // If the secondary instance was invoked with --hidden (such as duplicate autostart
    // from Windows login, Startup folder shortcut, or background trigger), NEVER unhide
    // the main window.
    if (
      Array.isArray(commandLine) &&
      commandLine.some((arg) => typeof arg === 'string' && (arg === '--hidden' || arg.includes('hidden')))
    ) {
      return;
    }
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      if (!mainWindow.isVisible()) mainWindow.show();
      mainWindow.focus();
    }
  });
}

// Electron resolves Windows userData through the OS Known Folder API rather
// than APPDATA alone. Point only the packaged persistence smoke test at its
// isolated runner directories before Chromium initializes its profile.
if (isPersistenceSmokeTest() && process.env.APPDATA && path.isAbsolute(process.env.APPDATA)) {
  const userDataDirectoryName = path.basename(app.getPath('userData'));
  app.setPath('appData', process.env.APPDATA);
  app.setPath('userData', path.join(process.env.APPDATA, userDataDirectoryName));
}

// Preserve profiles, key assignments, and native settings for users upgrading
// from earlier `NØDE Grid Macro 1 Studio` installations into `NODE studio`.
if (app.isPackaged) {
  const currentUserDataDir = app.getPath('userData');
  migrateLegacyUserData({
    currentUserDataDir,
    appDataDir: path.dirname(currentUserDataDir),
  });
}

function getDevServerUrl() {
  try {
    const candidate = new URL(process.env.VITE_DEV_SERVER_URL || DEFAULT_DEV_SERVER_URL);
    if (
      candidate.protocol === 'http:' &&
      (candidate.hostname === 'localhost' || candidate.hostname === '127.0.0.1')
    ) {
      return candidate.href;
    }
  } catch {}
  return DEFAULT_DEV_SERVER_URL;
}

function getAppEntryUrl() {
  return app.isPackaged
    ? pathToFileURL(path.join(__dirname, '../dist/index.html')).href
    : getDevServerUrl();
}

function isTrustedAppUrl(rawUrl) {
  try {
    const url = new URL(rawUrl);
    const entry = new URL(getAppEntryUrl());
    if (app.isPackaged) {
      if (url.protocol !== 'file:') return false;
      const requestedPath = path.resolve(fileURLToPath(url));
      const expectedPath = path.resolve(fileURLToPath(entry));
      // Windows file paths are case-insensitive; Chromium and Node may preserve
      // different drive/path casing for the same packaged app entry.
      return process.platform === 'win32'
        ? requestedPath.toLowerCase() === expectedPath.toLowerCase()
        : requestedPath === expectedPath;
    }
    return url.origin === entry.origin && url.pathname === entry.pathname;
  } catch {
    return false;
  }
}

function isTrustedRenderer(event) {
  const frame = event.senderFrame;
  // WebFrameMain identifies the top frame with a null parent; `isMainFrame`
  // is available in renderer process APIs, not on IPC's senderFrame object.
  return Boolean(
    mainWindow &&
    event.sender === mainWindow.webContents &&
    frame?.parent === null &&
    isTrustedAppUrl(frame.url)
  );
}

function getRendererTrustDiagnostics(event) {
  const frame = event.senderFrame;
  const senderUrl = event.sender?.getURL?.() || '';
  return {
    hasMainWindow: Boolean(mainWindow),
    senderMatchesMainWindow: Boolean(mainWindow && event.sender === mainWindow.webContents),
    hasSenderFrame: Boolean(frame),
    senderFrameIsMain: frame ? frame.parent === null : null,
    senderFrameUrl: frame?.url || null,
    senderUrl: senderUrl || null,
    expectedAppUrl: getAppEntryUrl(),
    senderFrameUrlTrusted: frame ? isTrustedAppUrl(frame.url) : false,
    senderUrlTrusted: senderUrl ? isTrustedAppUrl(senderUrl) : false,
  };
}

let currentCheatSheetHotkey = null;

function updateCheatSheetGlobalHotkey(settings) {
  try {
    if (currentCheatSheetHotkey) {
      globalShortcut.unregister(currentCheatSheetHotkey);
      currentCheatSheetHotkey = null;
    }
  } catch {}
  const isEnabled = settings ? settings.cheatSheetGlobalHotkeyEnabled !== false : true;
  if (!isEnabled) return;
  const rawHotkey = (settings && typeof settings.cheatSheetGlobalHotkey === 'string' && settings.cheatSheetGlobalHotkey.trim())
    ? settings.cheatSheetGlobalHotkey.trim()
    : 'Ctrl+Alt+M';
  const accelerator = rawHotkey.replace(/\bCtrl\b/g, 'CommandOrControl');
  try {
    const registered = globalShortcut.register(accelerator, () => {
      cheatSheet.command('toggle');
    });
    if (registered) {
      currentCheatSheetHotkey = accelerator;
    } else {
      console.warn(`Could not register global hotkey: ${accelerator}`);
    }
  } catch (error) {
    console.warn(`Error registering global hotkey ${accelerator}:`, error?.message || error);
  }
}

function isAllowedExternalUrl(rawUrl) {
  try {
    const url = new URL(rawUrl);
    const host = url.hostname.toLowerCase();
    return (
      url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      (host === 'github.com' || host === 'david-8837.github.io')
    );
  } catch {
    return false;
  }
}

function isAllowedHardwareOrigin(origin) {
  if (typeof origin !== 'string') return false;
  if (app.isPackaged) {
    return origin === 'null' || origin === 'file://' || origin.startsWith('file:');
  }
  return origin === new URL(getDevServerUrl()).origin;
}

function getInitialWindowBounds() {
  const workArea = screen.getPrimaryDisplay().workAreaSize;
  const width = Math.min(1280, Math.max(640, workArea.width - 32));
  const height = Math.min(840, Math.max(520, workArea.height - 32));
  return {
    width,
    height,
    minWidth: Math.min(900, width),
    minHeight: Math.min(600, height),
  };
}

const {
  writeVisualSmokeDiagnostics,
  writePersistenceSmokeDiagnostics,
  startVisualSmokeCapture,
  startPersistenceSmokeTest,
} = createSmokeTestController({
  app,
  BrowserWindow,
  cheatSheet,
  getMainWindow: () => mainWindow,
  getAppSettingsPath,
  isVisualSmokeTest,
  isPersistenceSmokeTest,
});

function createWindow() {
  const bounds = getInitialWindowBounds();
  const isWindowedSmokeTest = isVisualSmokeTest() || isPersistenceSmokeTest();
  const useFullscreenFramelessWindow =
    process.platform === 'win32' && !isWindowedSmokeTest;
  if (isVisualSmokeTest()) {
    const workArea = screen.getPrimaryDisplay().workAreaSize;
    bounds.width = Math.min(1100, Math.max(640, workArea.width - 32));
    bounds.height = Math.min(700, Math.max(520, workArea.height - 32));
    bounds.minWidth = Math.min(900, bounds.width);
    bounds.minHeight = Math.min(600, bounds.height);
  }

  mainWindow = new BrowserWindow({
    ...bounds,
    center: true,
    ...(useFullscreenFramelessWindow
      ? { frame: false, fullscreen: true }
      : {}),
    backgroundColor: '#0a0a0a',
    title: 'NODE studio',
    ...(!useFullscreenFramelessWindow
      ? {
          titleBarStyle: 'hidden',
          titleBarOverlay: {
            color: '#0e0e0e',
            symbolColor: '#ffffff',
            height: 38,
          },
        }
      : {}),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      webSecurity: true,
      sandbox: true, // Hardened Sandbox Enabled
      // Multi-action tap/hold gestures are timed in the renderer against a 200ms
      // tapping term. Chromium throttles hidden-window timers to ~1s, which would
      // turn every tap into a hold once the app is minimized or tray-hidden.
      // Physical keys must behave identically whether or not the window is visible.
      backgroundThrottling: false,
    },
    icon: path.join(__dirname, '../public/favicon.ico'),
    show: false,
  });

  const ses = mainWindow.webContents.session;

  // Enforce strict Content Security Policy (CSP) headers across all session responses
  ses.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [
          "default-src 'self' file:; " +
          "script-src 'self' file: 'unsafe-inline' blob:; " +
          "style-src 'self' file: 'unsafe-inline' https://fonts.googleapis.com; " +
          "font-src 'self' file: data: https://fonts.gstatic.com; " +
          "img-src 'self' file: data: blob:; " +
          "connect-src 'self' file: http://localhost:* ws://localhost:* http://127.0.0.1:* ws://127.0.0.1:* https://api.github.com; " +
          "object-src 'none'; " +
          "base-uri 'self';"
        ],
      },
    });
  });

  // Limit device access to the expected QMK/VIA Raw HID keyboard interface
  // and only from the trusted app window/origin.
  ses.setDevicePermissionHandler((details) => {
    if (!isAllowedHardwareOrigin(details.origin) || !details.device) return false;
    if (details.deviceType === 'hid') {
      return details.device.vendorId === 0xfeed && details.device.productId === 0x6001;
    }
    return false;
  });

  ses.setPermissionCheckHandler((webContents, permission, requestingOrigin) => {
    if (
      webContents !== mainWindow?.webContents ||
      !isTrustedAppUrl(webContents.getURL())
    ) {
      return false;
    }
    if (permission === 'notifications') return true;
    if (permission === 'hid') {
      return isAllowedHardwareOrigin(requestingOrigin);
    }
    return false;
  });

  ses.setPermissionRequestHandler((webContents, permission, callback, details) => {
    if (
      webContents !== mainWindow?.webContents ||
      !isTrustedAppUrl(webContents.getURL())
    ) {
      callback(false);
      return;
    }
    if (permission === 'notifications') {
      callback(true);
      return;
    }
    if (permission === 'hid') {
      callback(isAllowedHardwareOrigin(details?.requestingUrl || webContents.getURL()));
      return;
    }
    callback(false);
  });

  ses.on('select-hid-device', (event, details, callback) => {
    event.preventDefault();
    const viaDevice = (details.deviceList || []).find(
      (device) => device.vendorId === 0xfeed && device.productId === 0x6001
    );
    callback(viaDevice?.deviceId || '');
  });

  ses.on('hid-device-added', (event, device) => {
    if (device.vendorId === 0xfeed && device.productId === 0x6001) {
      mainWindow?.webContents.send('hid-device-hotplug', {
        action: 'connect',
        deviceName: device.productName || 'Grid Macro 1',
      });
    }
  });

  ses.on('hid-device-removed', (event, device) => {
    if (device.vendorId === 0xfeed && device.productId === 0x6001) {
      mainWindow?.webContents.send('hid-device-hotplug', { action: 'disconnect' });
    }
  });

  const handleUntrustedNavigation = (event, targetUrl) => {
    if (isTrustedAppUrl(targetUrl)) return;
    event.preventDefault();
    try {
      const parsedUrl = new URL(targetUrl);
      if (parsedUrl.protocol === 'http:' || parsedUrl.protocol === 'https:') {
        shell.openExternal(parsedUrl.href);
      }
    } catch {}
  };
  mainWindow.webContents.on('will-navigate', handleUntrustedNavigation);
  mainWindow.webContents.on('will-redirect', handleUntrustedNavigation);

  if (isPersistenceSmokeTest()) {
    mainWindow.webContents.once('did-finish-load', startPersistenceSmokeTest);
    mainWindow.webContents.on(
      'did-fail-load',
      (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
        if (!isMainFrame) return;
        const details = { stage: 'persistence-load-failed', errorCode, errorDescription, validatedURL };
        writePersistenceSmokeDiagnostics(details);
        console.error('Installed-app persistence smoke could not load:', JSON.stringify(details));
        app.exit(1);
      }
    );
  }

  // Packaged builds load the Vite output using file://; its relative asset base
  // keeps the inline configurator and static public assets working inside asar.
  if (isDev) {
    mainWindow.loadURL(getAppEntryUrl());
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  if (isVisualSmokeTest()) {
    // A packaged smoke-test window is initially hidden. Start from
    // did-finish-load so the test cannot hang if ready-to-show is delayed by
    // headless/virtualized Windows graphics; the capture function guards
    // against this and ready-to-show racing each other.
    mainWindow.webContents.once('did-finish-load', startVisualSmokeCapture);
    mainWindow.webContents.on(
      'did-fail-load',
      (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
        if (!isMainFrame) return;
        const diagnostics = {
          stage: 'main-frame-load-failed',
          errorCode,
          errorDescription,
          validatedURL,
        };
        writeVisualSmokeDiagnostics(diagnostics);
        console.error('Packaged UI failed to load:', diagnostics);
        app.exit(1);
      }
    );
    mainWindow.webContents.on('render-process-gone', (_event, details) => {
      const diagnostics = { stage: 'renderer-process-gone', ...details };
      writeVisualSmokeDiagnostics(diagnostics);
      console.error('Packaged UI renderer exited unexpectedly:', diagnostics);
      app.exit(1);
    });
  }

  mainWindow.once('ready-to-show', () => {
    if (!isPersistenceSmokeTest() && !isAutoStartHidden()) mainWindow.show();
    if (isDev) {
      mainWindow.webContents.openDevTools({ mode: 'detach' });
    } else {
      startVisualSmokeCapture();
    }

    if (process.platform === 'win32') {
      try {
        if (!activeWindowTracker) {
          activeWindowTracker = createActiveWindowTracker({
            onActiveWindowChange: (windowInfo) => {
              if (mainWindow && !mainWindow.isDestroyed()) {
                mainWindow.webContents.send('active-window-changed', windowInfo);
              }
            },
          });
          activeWindowTracker.start();
        }
      } catch (err) {
        console.warn('Could not initialize active window tracker:', err);
      }
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const parsed = new URL(url);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        shell.openExternal(url);
      }
    } catch {}
    return { action: 'deny' };
  });

  mainWindow.on('close', (event) => {
    if (!isQuitting && !isVisualSmokeTest() && !isPersistenceSmokeTest()) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.on('closed', () => {
    if (activeWindowTracker) {
      activeWindowTracker.stop();
      activeWindowTracker = null;
    }
    cheatSheet.destroy();
    mainWindow = null;
    void desktopActionExecutor.setSimulationEnabled(false);
  });
}

// Only the trusted studio renderer can control the HUD; the HUD has no control IPC.
ipcMain.handle('cheat-sheet-update', (event, snapshot) =>
  isTrustedRenderer(event) && snapshot && typeof snapshot === 'object' && cheatSheet.update(snapshot));
ipcMain.handle('cheat-sheet-command', (event, command, token) =>
  isTrustedRenderer(event) && typeof command === 'string' && cheatSheet.command(command, token));

const { registerIpcHandlers } = require('./ipcHandlers.cjs');
registerIpcHandlers({
  app,
  dialog,
  ipcMain,
  Notification,
  shell,
  validateRp2040Uf2,
  desktopActionExecutor,
  listInstalledApplications: listAllInstalledApplications,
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
  getCurrentCheatSheetHotkey: () => currentCheatSheetHotkey,
  getMainWindow: () => mainWindow,
  isPersistenceSmokeTest,
  setIsQuitting: (value) => {
    isQuitting = value;
  },
});

function createSystemTray() {
  if (appTray) return;
  appTray = createAppSystemTray({
    app,
    Menu,
    nativeImage,
    Tray,
    getMainWindow: () => mainWindow,
    createWindow,
    isVisualSmokeTest,
    isPersistenceSmokeTest,
    onQuit: () => {
      isQuitting = true;
    },
  });
}

// App Lifecycle
app.whenReady().then(() => {
  if (process.platform === 'win32') {
    app.setAppUserModelId('com.node.gridmacro1');
  }
  writeVisualSmokeDiagnostics({ stage: 'app-ready', packaged: app.isPackaged });
  createWindow();
  createSystemTray();
  const currentSettings = readStoredAppSettings();
  updateCheatSheetGlobalHotkey(currentSettings);
  if (currentSettings.launchAtStartup && getSettingsCapabilities().launchAtStartup) {
    const startupArgs = currentSettings.startHiddenInTray ? ['--hidden'] : [];
    try {
      app.setLoginItemSettings({ openAtLogin: true, path: process.execPath, args: startupArgs });
    } catch {}
    setWindowsStartupShortcut(true, currentSettings.startHiddenInTray);
  }

  const template = [
    {
      label: 'NODE studio',
      submenu: [
        {
          label: 'Reload Configurator',
          accelerator: 'CmdOrCtrl+R',
          click: () => mainWindow && mainWindow.reload(),
        },
        {
          label: 'Hide to Background Tray',
          accelerator: 'CmdOrCtrl+H',
          click: () => mainWindow && mainWindow.hide(),
        },
        {
          label: 'Toggle Fullscreen',
          accelerator: 'F11',
          click: () =>
            mainWindow && mainWindow.setFullScreen(!mainWindow.isFullScreen()),
        },
        { type: 'separator' },
        {
          label: 'Quit NODE studio',
          accelerator: 'CmdOrCtrl+Q',
          click: () => {
            isQuitting = true;
            app.quit();
          },
        },
      ],
    },
    {
      label: 'Hardware',
      submenu: [
        {
          label: 'Sync to RP2040-Zero',
          click: () =>
            mainWindow &&
            mainWindow.webContents.send('trigger-hardware-sync'),
        },
        {
          label: 'Open Hardware Inspector',
          click: () =>
            mainWindow &&
            mainWindow.webContents.send('open-hardware-modal'),
        },
      ],
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'QMK Documentation',
          click: () => shell.openExternal('https://docs.qmk.fm'),
        },
        {
          label: 'Waveshare RP2040-Zero Pinout',
          click: () =>
            shell.openExternal(
              'https://www.waveshare.com/wiki/RP2040-Zero'
            ),
        },
      ],
    },
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });

  if (powerMonitor && typeof powerMonitor.on === 'function') {
    let isSystemIdleDimmed = false;
    const sendRgbIdleState = (dimmed) => {
      if (isSystemIdleDimmed === dimmed) return;
      isSystemIdleDimmed = dimmed;
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('system-rgb-idle', { dimmed });
      }
    };

    powerMonitor.on('lock-screen', () => {
      if (readStoredAppSettings().rgbDimOnScreenLock) sendRgbIdleState(true);
    });
    powerMonitor.on('suspend', () => {
      if (readStoredAppSettings().rgbDimOnScreenLock) sendRgbIdleState(true);
    });
    powerMonitor.on('unlock-screen', () => sendRgbIdleState(false));
    powerMonitor.on('resume', () => sendRgbIdleState(false));

    setInterval(() => {
      const settings = readStoredAppSettings();
      if (!settings.rgbIdleTimeoutMinutes || settings.rgbIdleTimeoutMinutes <= 0) {
        if (isSystemIdleDimmed) sendRgbIdleState(false);
        return;
      }
      if (typeof powerMonitor.getSystemIdleTime === 'function') {
        const idleSeconds = powerMonitor.getSystemIdleTime();
        if (idleSeconds >= settings.rgbIdleTimeoutMinutes * 60) {
          sendRgbIdleState(true);
        } else if (isSystemIdleDimmed && idleSeconds < 5) {
          sendRgbIdleState(false);
        }
      }
    }, 15000);
  }
});

app.on('before-quit', (event) => {
  isQuitting = true;
  try {
    globalShortcut.unregisterAll();
  } catch {}
  if (appTray) {
    appTray.destroy();
    appTray = null;
  }
  if (completingQuit) return;
  event.preventDefault();
  completingQuit = true;
  void desktopActionExecutor.close().finally(() => app.quit());
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

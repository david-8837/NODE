const fs = require('fs');
const path = require('path');

function createSystemTray({
  app,
  Menu,
  nativeImage,
  Tray,
  getMainWindow,
  createWindow,
  isVisualSmokeTest,
  isPersistenceSmokeTest,
  onQuit,
}) {
  if (isVisualSmokeTest() || isPersistenceSmokeTest()) return null;
  try {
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
    const trayIcon = nativeImage.createFromPath(iconPath);
    if (trayIcon.isEmpty()) return null;

    const tray = new Tray(trayIcon);
    tray.setToolTip('NØDE Studio');

    const restoreAndFocus = () => {
      const mainWindow = getMainWindow();
      if (!mainWindow) {
        createWindow();
      } else {
        if (mainWindow.isMinimized()) mainWindow.restore();
        if (!mainWindow.isVisible()) mainWindow.show();
        mainWindow.focus();
      }
    };

    const trayMenu = Menu.buildFromTemplate([
      { label: 'Open NØDE Studio', click: restoreAndFocus },
      {
        label: 'Hide to Background',
        click: () => {
          const mainWindow = getMainWindow();
          if (mainWindow) mainWindow.hide();
        },
      },
      {
        label: 'Sync to RP2040-Zero',
        click: () => {
          const mainWindow = getMainWindow();
          if (mainWindow) mainWindow.webContents.send('trigger-hardware-sync');
        },
      },
      { type: 'separator' },
      {
        label: 'Quit NØDE Studio',
        click: () => {
          onQuit();
          app.quit();
        },
      },
    ]);

    tray.setContextMenu(trayMenu);
    tray.on('click', restoreAndFocus);
    tray.on('double-click', restoreAndFocus);
    return tray;
  } catch {
    return null;
  }
}

module.exports = { createSystemTray };

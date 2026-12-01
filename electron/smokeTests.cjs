const fs = require('fs');
const path = require('path');

function createSmokeTestController({
  app,
  BrowserWindow,
  cheatSheet,
  getMainWindow,
  getAppSettingsPath,
  isVisualSmokeTest,
  isPersistenceSmokeTest,
}) {
  let visualSmokeCaptureStarted = false;
  let persistenceSmokeTestStarted = false;

  function writeVisualSmokeDiagnostics(details) {
    if (!isVisualSmokeTest()) return;
    const diagnosticsPath = process.env.NODE_GRID_VISUAL_SMOKE_DIAGNOSTICS;
    if (!diagnosticsPath) return;
    try {
      fs.mkdirSync(path.dirname(diagnosticsPath), { recursive: true });
      fs.writeFileSync(
        diagnosticsPath,
        JSON.stringify({ ...details, timestamp: new Date().toISOString() }, null, 2)
      );
    } catch (error) {
      console.error('Could not write packaged UI smoke diagnostics:', error);
    }
  }

  async function captureVisualSmokeScreenshot() {
    const mainWindow = getMainWindow();
    const screenshotPath = process.env.NODE_GRID_VISUAL_SMOKE_SCREENSHOT;
    let renderedUi = null;
    try {
      if (!screenshotPath) {
        throw new Error('NODE_GRID_VISUAL_SMOKE_SCREENSHOT must name the PNG output path');
      }

      // Let the initial UI animation finish so the artifact shows the normal app,
      // not its entry transition.
      await new Promise((resolve) => setTimeout(resolve, 650));
      if (!mainWindow || mainWindow.isDestroyed()) {
        throw new Error('The packaged application window closed before capture');
      }

      renderedUi = await mainWindow.webContents.executeJavaScript(`(() => {
        const root = document.querySelector('#root');
        const keySlots = Array.from(root?.querySelectorAll('[data-drop-slot]') || [])
          .map((element) => element.getAttribute('data-drop-slot'))
          .filter((slot) => /^r[1-3]c[1-3]$/.test(slot));
        const navText = root?.querySelector('nav')?.textContent || '';
        const centerPad = root?.querySelector('div.absolute.inset-0.flex.flex-col.items-center.justify-center.pointer-events-none.z-10');
        const gate = root?.querySelector('[data-testid="device-connection-gate"]');
        return {
          title: document.title,
          appMounted: Boolean(root?.firstElementChild),
          keyCount: keySlots.length,
          hasEncoder: Boolean(root?.querySelector('button[title^="Dial:"]')),
          hasNavigation: ['Keymap', 'Preset', 'Settings'].every((label) => navText.includes(label)),
          centerPadPosition: centerPad ? getComputedStyle(centerPad).position : null,
          gateVisible: Boolean(gate),
          gateHeadline: gate?.querySelector('h1')?.textContent?.trim() || '',
          gateHasIllustration: Boolean(gate?.querySelector('[aria-label="Micro Pad illustration"]')),
          gateHasRetry: Boolean(gate?.querySelector('[data-testid="device-gate-retry"]')),
          viewport: { width: window.innerWidth, height: window.innerHeight },
        };
      })()`);

      if (!renderedUi.appMounted) {
        throw new Error(`Packaged UI did not pass its visual smoke checks: ${JSON.stringify(renderedUi)}`);
      }
      if (renderedUi.gateVisible) {
        if (
          renderedUi.gateHeadline !== 'Connect your Micro Pad to continue.' ||
          !renderedUi.gateHasIllustration ||
          !renderedUi.gateHasRetry ||
          renderedUi.keyCount !== 0 ||
          renderedUi.hasNavigation
        ) {
          throw new Error(`Packaged connection gate is incomplete or leaked editing controls: ${JSON.stringify(renderedUi)}`);
        }
      } else if (
        renderedUi.keyCount !== 9 ||
        !renderedUi.hasEncoder ||
        !renderedUi.hasNavigation ||
        renderedUi.centerPadPosition !== 'relative'
      ) {
        throw new Error(`Packaged UI did not pass its visual smoke checks: ${JSON.stringify(renderedUi)}`);
      }

      const image = await mainWindow.webContents.capturePage();
      const png = image.toPNG();
      if (png.length < 4 * 1024) {
        throw new Error(`Screenshot is unexpectedly small (${png.length} bytes)`);
      }
      fs.mkdirSync(path.dirname(screenshotPath), { recursive: true });
      fs.writeFileSync(screenshotPath, png);

      const hudSent = await mainWindow.webContents.executeJavaScript(`(async () => {
        const updated = await window.electronAPI.updateCheatSheet({ layer: 2, available: true, keys: ['Ctrl + C', 'Volume Up', '', '', '', '', '', '', ''], encoder: { ccw: 'Volume Down', press: 'Mute', cw: 'Volume Up' } });
        const shown = await window.electronAPI.commandCheatSheet('show');
        return updated && shown;
      })()`);
      if (!hudSent) throw new Error('Packaged Cheat-Sheet IPC rejected the smoke test');
      const hud = BrowserWindow.getAllWindows().find((candidate) => candidate !== mainWindow);
      if (!hud) throw new Error('Packaged Cheat-Sheet window was not created');
      if (hud.webContents.isLoadingMainFrame()) {
        await Promise.race([
          new Promise((resolve) => hud.webContents.once('did-finish-load', resolve)),
          new Promise((_, reject) => setTimeout(() => reject(new Error('Cheat-Sheet failed to load')), 15000)),
        ]);
      }
      const hudContent = await hud.webContents.executeJavaScript(`(() => {
        const panel = document.querySelector('main');
        const grid = document.querySelector('.keys');
        const panelRect = panel.getBoundingClientRect();
        const keys = Array.from(document.querySelectorAll('.key'));
        return {
          layer: document.querySelector('#layer')?.textContent,
          keys: keys.map(node => node.textContent),
          encoder: ['ccw', 'press', 'cw'].map(direction => document.getElementById('dial-' + direction)?.textContent),
          hasDial: !!document.querySelector('.dial'),
          actionPanels: document.querySelectorAll('.dial-action').length,
          hasCopyIcon: !!document.querySelector('.key svg'),
          transparent: ['html', 'body'].every(selector => { const style = getComputedStyle(document.querySelector(selector)); return style.backgroundColor === 'rgba(0, 0, 0, 0)' && style.backgroundImage === 'none'; }),
          outlines: keys.length === 9 && getComputedStyle(panel).overflow === 'visible' && getComputedStyle(grid).overflow === 'visible' && getComputedStyle(panel).borderTopWidth === '1px' && getComputedStyle(panel).borderTopStyle === 'solid' && getComputedStyle(panel).borderRadius === '22px' && keys.every(node => {
            const style = getComputedStyle(node), rect = node.getBoundingClientRect();
            return ['Top', 'Right', 'Bottom', 'Left'].every(side => style['border' + side + 'Width'] === '1px' && style['border' + side + 'Style'] === 'solid' && style['border' + side + 'Color'] === 'rgba(255, 255, 255, 0.85)') && style.borderRadius === '14px' && rect.width > 0 && rect.height > 0 && rect.left >= panelRect.left && rect.top >= panelRect.top && rect.right <= panelRect.right && rect.bottom <= panelRect.bottom;
          }),
        };
      })()`);
      if (
        !hud.isVisible() ||
        !hud.isAlwaysOnTop() ||
        hud.isFocusable() ||
        (process.platform === 'win32' && !cheatSheet.isBlurEnabled()) ||
        !hudContent.transparent ||
        !hudContent.outlines ||
        hudContent.layer !== 'LAYER 2' ||
        hudContent.keys.length !== 9 ||
        !hudContent.hasDial ||
        hudContent.actionPanels !== 3 ||
        !hudContent.hasCopyIcon ||
        hudContent.encoder.join('|') !== 'Volume Down|Mute|Volume Up' ||
        hudContent.keys[0] !== 'Ctrl + C' ||
        hudContent.keys[1] !== 'Volume Up'
      ) {
        throw new Error(`Packaged Cheat-Sheet smoke failed: ${JSON.stringify(hudContent)}`);
      }
      await mainWindow.webContents.executeJavaScript(`window.electronAPI.commandCheatSheet('hide')`);
      if (hud.isVisible()) throw new Error('Packaged Cheat-Sheet did not hide');
      console.log('Packaged Cheat-Sheet IPC, rendering, visibility, always-on-top and non-focusable checks passed');
      console.log(
        `Packaged UI visual smoke test passed (${renderedUi.gateVisible ? 'connection gate' : 'configurator'}): ` +
          `${screenshotPath} (${png.length} bytes)`
      );
      app.exit(0);
    } catch (error) {
      const diagnostics = {
        stage: 'capture-failed',
        error: error instanceof Error ? error.message : String(error),
        renderedUi,
        windowBounds: mainWindow && !mainWindow.isDestroyed() ? mainWindow.getBounds() : null,
        pageUrl: mainWindow && !mainWindow.isDestroyed() ? mainWindow.webContents.getURL() : null,
      };
      writeVisualSmokeDiagnostics(diagnostics);
      console.error('Packaged UI visual smoke test failed:', JSON.stringify(diagnostics));
      app.exit(1);
    }
  }

  function startVisualSmokeCapture() {
    const mainWindow = getMainWindow();
    if (!isVisualSmokeTest() || visualSmokeCaptureStarted || !mainWindow) return;
    visualSmokeCaptureStarted = true;
    writeVisualSmokeDiagnostics({ stage: 'capture-started', pageUrl: mainWindow.webContents.getURL() });
    mainWindow.show();
    void captureVisualSmokeScreenshot();
  }

  function writePersistenceSmokeDiagnostics(details) {
    const diagnosticsPath = process.env.NODE_GRID_PERSISTENCE_SMOKE_DIAGNOSTICS;
    if (!diagnosticsPath) return;
    try {
      fs.mkdirSync(path.dirname(diagnosticsPath), { recursive: true });
      fs.writeFileSync(
        diagnosticsPath,
        JSON.stringify(
          {
            appDataEnvironment: process.env.APPDATA || null,
            localAppDataEnvironment: process.env.LOCALAPPDATA || null,
            appDataPath: app.getPath('appData'),
            userDataPath: app.getPath('userData'),
            settingsFilePath: getAppSettingsPath(),
            ...details,
            timestamp: new Date().toISOString(),
          },
          null,
          2
        )
      );
    } catch (error) {
      console.error('Could not write installed-app persistence diagnostics:', error);
    }
  }

  async function runPersistenceSmokeTest() {
    const mainWindow = getMainWindow();
    const phase = process.env.NODE_GRID_PERSISTENCE_PHASE;
    const profileName = 'Installed persistence smoke profile';
    try {
      if (!mainWindow || mainWindow.isDestroyed()) throw new Error('Persistence smoke window is unavailable');
      if (phase === 'write') {
        const ready = await mainWindow.webContents.executeJavaScript(`new Promise((resolve, reject) => {
          const deadline = Date.now() + 25000;
          const check = () => {
            if (document.querySelector('#root')?.firstElementChild) return resolve(true);
            if (Date.now() >= deadline) return reject(new Error('Renderer did not mount before the persistence write'));
            setTimeout(check, 100);
          };
          check();
        })`);
        if (!ready) throw new Error('Renderer was not ready to persist test data');
        await new Promise((resolve) => setTimeout(resolve, 250));
        const state = {
          v: 1,
          profiles: [
            {
              id: 'installed-persistence-smoke-profile',
              name: profileName,
              color: '#0051ff',
              layers: [
                {
                  r1c1: {
                    label: 'Smoke shortcut',
                    binding: 'Smoke shortcut (Ctrl + Shift + S)',
                    actionType: 'Shortcut',
                    execution: { kind: 'shortcut', value: 'Ctrl + Shift + S' },
                  },
                },
              ],
            },
          ],
          activeProfileIndex: 0,
          customItems: {
            Action: [
              {
                id: 'installed-persistence-smoke-action',
                main: 'Smoke sequence',
                listLabel: 'Smoke sequence (Ctrl + S)',
                macropadLabel: 'Smoke',
                execution: {
                  kind: 'sequence',
                  steps: [{ kind: 'key', key: 'Ctrl + S', mode: 'press-release' }],
                },
              },
            ],
            'Multi-A': [],
            'Smart-A': [],
          },
        };
        const serializedState = JSON.stringify(state);
        const result = await mainWindow.webContents.executeJavaScript(`(async () => {
          const setting = await window.electronAPI?.setAppSetting('allowTerminalSmartActions', true);
          if (!setting?.ok || setting.settings?.allowTerminalSmartActions !== true) {
            const error = setting?.error || 'Native Settings did not save the terminal-action preference';
            throw new Error(error + (setting?.diagnostics ? ' ' + JSON.stringify(setting.diagnostics) : ''));
          }
          window.localStorage.setItem('cm2.state.v2', ${JSON.stringify(serializedState)});
          const savedState = JSON.parse(window.localStorage.getItem('cm2.state.v2') || 'null');
          if (savedState?.profiles?.[0]?.name !== ${JSON.stringify(profileName)}) {
            throw new Error('The profile state was not written to the installed app storage');
          }
          return { settingSaved: true, profileSaved: true };
        })()`);
        await new Promise((resolve) => setTimeout(resolve, 750));
        writePersistenceSmokeDiagnostics({ stage: 'write-complete', ...result });
      } else if (phase === 'verify') {
        const result = await mainWindow.webContents.executeJavaScript(`(async () => {
          const expectedName = ${JSON.stringify(profileName)};
          const deadline = Date.now() + 30000;
          while (Date.now() < deadline) {
            const root = document.querySelector('#root');
            const mounted = Boolean(root?.firstElementChild);
            const gateVisible = Boolean(root?.querySelector('[data-testid="device-connection-gate"]'));
            const profileVisible = Array.from(document.querySelectorAll('[title]')).some((element) =>
              element.getAttribute('title') === expectedName && element.textContent?.trim() === expectedName
            );
            if (mounted) {
              const native = await window.electronAPI?.getAppSettings();
              const rawState = window.localStorage.getItem('cm2.state.v2');
              const state = rawState ? JSON.parse(rawState) : null;
              const shortcut = state?.profiles?.[0]?.layers?.[0]?.r1c1?.execution;
              const custom = state?.customItems?.Action?.[0]?.execution;
              if (
                native?.ok &&
                native.settings?.allowTerminalSmartActions === true &&
                state?.profiles?.[0]?.name === expectedName &&
                shortcut?.kind === 'shortcut' &&
                shortcut?.value === 'Ctrl + Shift + S' &&
                custom?.kind === 'sequence' &&
                custom?.steps?.[0]?.key === 'Ctrl + S'
              ) {
                if (!gateVisible && !profileVisible) {
                  throw new Error('The configurator rendered without the saved profile visible');
                }
                return {
                  settingRestored: true,
                  profileLoaded: true,
                  structuredExecutionRestored: true,
                  profileName: expectedName,
                  connectionGateVisible: gateVisible,
                  profileVisibleInEditor: profileVisible,
                };
              }
            }
            await new Promise((resolve) => setTimeout(resolve, 100));
          }
          throw new Error('Native Settings or structured profile data did not survive the app restart');
        })()`);
        writePersistenceSmokeDiagnostics({ stage: 'verify-complete', ...result });
      } else {
        throw new Error('NODE_GRID_PERSISTENCE_PHASE must be write or verify');
      }
      console.log(`Installed-app persistence smoke test passed (${phase})`);
      app.quit();
    } catch (error) {
      const details = {
        stage: 'persistence-smoke-failed',
        phase,
        error: error instanceof Error ? error.message : String(error),
        pageUrl: mainWindow && !mainWindow.isDestroyed() ? mainWindow.webContents.getURL() : null,
      };
      writePersistenceSmokeDiagnostics(details);
      console.error('Installed-app persistence smoke test failed:', JSON.stringify(details));
      app.exit(1);
    }
  }

  function startPersistenceSmokeTest() {
    const mainWindow = getMainWindow();
    if (!isPersistenceSmokeTest() || persistenceSmokeTestStarted || !mainWindow) return;
    persistenceSmokeTestStarted = true;
    void runPersistenceSmokeTest();
  }

  return {
    writeVisualSmokeDiagnostics,
    writePersistenceSmokeDiagnostics,
    startVisualSmokeCapture,
    startPersistenceSmokeTest,
  };
}

module.exports = { createSmokeTestController };

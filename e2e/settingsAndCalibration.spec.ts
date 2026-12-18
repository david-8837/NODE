import { test, expect } from '@playwright/test';

test.describe('Settings Auto-Switch, Ink-Bleed Theme & Calibration E2E', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      const slots = ['r1c1', 'r1c2', 'r1c3', 'r2c1', 'r2c2', 'r2c3', 'r3c1', 'r3c2', 'r3c3'];
      const snapshot = {
        protocolVersion: 12,
        layerCount: 4,
        capturedLayerCount: 4,
        layers: Array.from({ length: 4 }, () => ({
          keys: Object.fromEntries(slots.map((s) => [s, 0])),
          enc: { ccw: 0, cw: 0, press: 0 },
        })),
      };
      const statusObj = {
        state: 'connected',
        device: 'Grid Macro 1',
        fw: 'VIA 01020304',
        path: 'VIA 4 layers',
        layerCount: 4,
        deviceActiveLayer: 0,
        activeProfileSlot: 0,
      };
      const hardwareEventListeners = new Set<(event: unknown) => void>();
      (window as unknown as { emitMacropadEvent: (event: unknown) => void }).emitMacropadEvent = (event) => {
        for (const listener of hardwareEventListeners) listener(event);
      };
      (window as unknown as { macropad: unknown }).macropad = {
        getStatus: () => Promise.resolve(statusObj),
        onStatus: (cb: (s: typeof statusObj) => void) => {
          cb(statusObj);
          return () => {};
        },
        onEvent: (cb: (event: unknown) => void) => {
          hardwareEventListeners.add(cb);
          return () => hardwareEventListeners.delete(cb);
        },
        getFile: async () => ({ ok: false }),
        putFile: async () => ({ ok: true }),
        request: async (req: { cmd: string }) => {
          if (req.cmd === 'get_config') return { ok: true, snapshot };
          return { ok: true };
        },
      };

      const settingsState: Record<string, unknown> = {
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
      };
      const capabilities = {
        launchAtStartup: false,
        firmwareFlash: false,
        externalLinks: true,
        autoSwitchProfile: true,
      };
      (window as unknown as { electronAPI: unknown }).electronAPI = {
        isElectron: true,
        platform: 'win32',
        getAppSettings: async () => ({ ok: true, settings: { ...settingsState }, capabilities }),
        setAppSetting: async (key: string, value: unknown) => {
          settingsState[key] = value;
          return { ok: true, settings: { ...settingsState }, capabilities };
        },
        getInstalledApplications: async () => ({
          ok: true,
          apps: [
            { name: 'Visual Studio Code', shortcutPath: 'C:\\Apps\\VSCode.lnk' },
            { name: 'Blender', shortcutPath: 'C:\\Apps\\Blender.lnk' },
          ],
        }),
      };
    });
  });

  test('toggles dark/light mode with ink-bleed transition and configures app+layer rules & fallback', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Settings' }).click();

    const darkSwitch = page.getByRole('switch', { name: /deep matte black/i });
    await darkSwitch.click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await darkSwitch.click();
    await expect(page.locator('html')).not.toHaveClass(/dark/);

    const autoSwitch = page.getByRole('switch', { name: /focus a matching app/i });
    await autoSwitch.click();

    await page.getByRole('button', { name: 'Choose app for rule' }).hover();
    await page.getByRole('button', { name: 'Visual Studio Code' }).click();

    await page.getByRole('button', { name: 'Target profile for app rule' }).nth(1).hover();
    await page.getByRole('option', { name: 'Layer 1' }).click();

    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(page.getByText('Visual Studio Code')).toBeVisible();
    await expect(page.getByText('· L1')).toBeVisible();

    await page.getByRole('button', { name: 'Fallback profile when no app matches' }).hover();
    await page.getByRole('option', { name: 'Default Profile' }).click();
    await expect(page.getByRole('button', { name: 'Fallback layer when no app matches' })).toBeVisible();
  });

  test('opens Multi-Action timing calibration tester and applies a measured tapping term', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Open key mapping', exact: true }).click();
    await page.getByRole('button', { name: 'Multi-A' }).click();
    await page.getByRole('button', { name: 'New Multiaction' }).click();

    await page.getByRole('button', { name: 'Calibrate' }).click();
    const pad = page.locator('.calibration-pad');
    await expect(pad).toContainText(/Press and release any key on your macropad/i);
    await page.evaluate(async () => {
      const emit = (window as unknown as {
        emitMacropadEvent?: (event: unknown) => void;
      }).emitMacropadEvent;
      if (!emit) throw new Error('Macropad event mock is unavailable');
      const tap = async () => {
        emit({ type: 'matrix_state', slotId: 'r1c1', pressed: true });
        await new Promise((resolve) => window.setTimeout(resolve, 80));
        emit({ type: 'matrix_state', slotId: 'r1c1', pressed: false });
        await new Promise((resolve) => window.setTimeout(resolve, 80));
      };
      await tap();
      await tap();
    });

    const applyBtn = page.getByRole('button', { name: /^Apply \d+ms$/ });
    await expect(applyBtn).toBeVisible();
    await applyBtn.click();
  });

  test('calibrates Tap in Settings via macropad events and adds a preset auto-switch rule on install', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Settings' }).click();

    await page.getByRole('button', { name: 'Tap', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Calibration capture pad for Tap' })).toBeVisible();

    await page.evaluate(async () => {
      const emit = (window as unknown as {
        emitMacropadEvent?: (event: unknown) => void;
      }).emitMacropadEvent;
      if (!emit) throw new Error('Macropad event mock is unavailable');
      emit({ type: 'matrix_state', slotId: 'r1c1', pressed: true });
      await new Promise((resolve) => window.setTimeout(resolve, 90));
      emit({ type: 'matrix_state', slotId: 'r1c1', pressed: false });
    });

    await expect(page.getByText(/Calibrated Tap: \d+ ms \(1\/3 samples\)/)).toBeVisible();
    await page.getByRole('button', { name: 'Done', exact: true }).click();

    await page.getByRole('button', { name: 'Preset' }).click();
    await page.getByLabel('Auto-switch to layer when app focuses').check();
    await page.getByRole('button', { name: 'Install YouTube preset' }).click();

    await page.getByRole('button', { name: 'Settings' }).click();
    await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
    await expect(page.getByText('YouTube', { exact: true })).toBeVisible();
    await expect(page.getByText('· L2')).toBeVisible();
  });
});

import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import {
  createAppSettingsTools,
  type AppSettingKey,
  type AppSettings,
  type SettingsCapabilities,
  type SupportLinkKey,
} from '../appSettings';
import type { LayerLedConfig } from '../components/LedSettingsPopover';
import type { AppProfileMappingRule } from '../activeWindow';
import type { QmkViaStatus } from '../qmkViaBridge';

export interface UseSettingsAndFirmwareOptions {
  setAppSettings: Dispatch<SetStateAction<AppSettings>>;
  setSettingsCapabilities: Dispatch<SetStateAction<SettingsCapabilities>>;
  deviceStatus: QmkViaStatus;
  layerLedConfigs: [LayerLedConfig, LayerLedConfig, LayerLedConfig, LayerLedConfig];
  syncRgbConfigsToDevice: (
    configs: [LayerLedConfig, LayerLedConfig, LayerLedConfig, LayerLedConfig],
    persist: boolean
  ) => void;
  showToast: (message: string) => void;
}

export function useSettingsAndFirmware({
  setAppSettings,
  setSettingsCapabilities,
  deviceStatus,
  layerLedConfigs,
  syncRgbConfigsToDevice,
  showToast,
}: UseSettingsAndFirmwareOptions) {
  const [firmwareCheckPending, setFirmwareCheckPending] = useState(false);
  const [firmwareAutoFlashPending, setFirmwareAutoFlashPending] = useState(false);

  const handleAppSettingChange = async (
    key: AppSettingKey,
    value: boolean | string | number | AppProfileMappingRule[]
  ) => {
    const tools = window.nodeStudioAppSettings ?? createAppSettingsTools(window);
    const result = await tools.set(key, value);
    if (!result.ok || !result.settings) {
      showToast(result.error || 'Could not save this setting');
      return;
    }
    setAppSettings(result.settings);
    if (result.capabilities) setSettingsCapabilities(result.capabilities);
    if (key === 'allowTerminalSmartActions') {
      showToast(
        value
          ? 'Terminal commands enabled. Only run commands you trust.'
          : 'Terminal command execution disabled'
      );
    } else if (key === 'cheatSheetGlobalHotkeyEnabled') {
      showToast(
        value
          ? 'Cheat Sheet global hotkey enabled'
          : 'Cheat Sheet global hotkey disabled'
      );
    } else if (key === 'cheatSheetGlobalHotkey') {
      showToast(`Global hotkey set to ${value}`);
    } else if (key === 'rotaryStepMultiplier') {
      showToast(`Rotary multiplier set to ${value}×`);
    } else if (key === 'autoSwitchProfile') {
      showToast(
        value
          ? 'Per-app auto-profile switching enabled'
          : 'Per-app auto-profile switching disabled'
      );
    }
  };

  const handleToggleCheatSheet = () => {
    if (window.electronAPI?.commandCheatSheet) {
      void window.electronAPI.commandCheatSheet('toggle');
      showToast('Toggled Acrylic Cheat Sheet HUD');
    } else {
      showToast('Acrylic Cheat Sheet HUD is available in the desktop app');
    }
  };

  const handleHideToTray = () => {
    if (window.electronAPI?.hide) {
      void window.electronAPI.hide();
    } else {
      showToast('Hide to tray is available in the desktop app');
    }
  };

  const handleOpenSupportLink = async (key: SupportLinkKey, label: string) => {
    const tools = window.nodeStudioAppSettings ?? createAppSettingsTools(window);
    const result = await tools.openSupport(key);
    showToast(result.ok ? `Opening ${label}` : result.error || `Could not open ${label}`);
  };

  const handleCheckFirmwareUpdate = async () => {
    setFirmwareCheckPending(true);
    try {
      const tools = window.nodeStudioAppSettings ?? createAppSettingsTools(window);
      const result = await tools.checkFirmware();
      const installedVersion =
        deviceStatus.state === 'connected'
          ? ` Connected device reports ${deviceStatus.fw || 'an unknown firmware version'}.`
          : '';
      showToast(`${result.message}${installedVersion}`);
    } catch (error) {
      showToast(`Firmware check failed: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setFirmwareCheckPending(false);
    }
  };

  const handleOneClickFirmwareUpdate = async () => {
    if (firmwareAutoFlashPending) return;
    setFirmwareAutoFlashPending(true);
    try {
      const tools = window.nodeStudioAppSettings ?? createAppSettingsTools(window);
      if (!tools.autoFlashFirmware) {
        showToast('One-click firmware update requires the desktop application.');
        return;
      }
      showToast('Checking latest firmware release…');
      const release = await tools.checkFirmware();
      if (release.state !== 'available' || !release.firmwareUrl) {
        showToast(release.message || 'No downloadable .uf2 firmware release found.');
        return;
      }
      if (deviceStatus.state === 'connected' && window.macropad?.request) {
        showToast('Rebooting Grid Macro 1 into BOOTSEL mode…');
        await window.macropad.request({ cmd: 'enter_bootloader' });
      } else {
        showToast('Waiting for RPI-RP2 BOOTSEL drive…');
      }
      const flashResult = await tools.autoFlashFirmware({ firmwareUrl: release.firmwareUrl });
      showToast(
        flashResult.ok
          ? flashResult.message || 'Firmware flashed successfully!'
          : flashResult.error || 'One-click firmware update failed'
      );
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'One-click firmware update failed');
    } finally {
      setFirmwareAutoFlashPending(false);
    }
  };

  useEffect(() => {
    const unsubscribe = window.electronAPI?.onSystemRgbIdle?.(({ dimmed }) => {
      if (deviceStatus.state !== 'connected' || !window.macropad?.request) return;
      if (dimmed) {
        const offConfigs: [LayerLedConfig, LayerLedConfig, LayerLedConfig, LayerLedConfig] = [
          { ...layerLedConfigs[0], preset: 'Off' },
          { ...layerLedConfigs[1], preset: 'Off' },
          { ...layerLedConfigs[2], preset: 'Off' },
          { ...layerLedConfigs[3], preset: 'Off' },
        ];
        syncRgbConfigsToDevice(offConfigs, false);
      } else {
        syncRgbConfigsToDevice(layerLedConfigs, false);
      }
    });
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [deviceStatus.state, layerLedConfigs, syncRgbConfigsToDevice]);

  const handleAdvanceFlash = async () => {
    const tools = window.nodeStudioAppSettings ?? createAppSettingsTools(window);
    const result = await tools.flashFirmware();
    if (result.cancelled) return;
    showToast(
      result.ok ? result.message || 'Firmware operation completed' : result.error || 'Firmware flashing failed'
    );
  };

  return {
    firmwareCheckPending,
    firmwareAutoFlashPending,
    handleAppSettingChange,
    handleToggleCheatSheet,
    handleHideToTray,
    handleOpenSupportLink,
    handleCheckFirmwareUpdate,
    handleOneClickFirmwareUpdate,
    handleAdvanceFlash,
  };
}

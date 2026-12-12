import { useCallback, useEffect, useRef, useState, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import { createCheatSheetTriggerHandler } from '../cheatSheet';
import { MAX_LAYER_COUNT, MAX_PROFILE_COUNT } from '../profileFiles';
import type { ProfileData } from '../presetLibrary';
import type { DeviceRgbConfig, QmkViaStatus } from '../qmkViaBridge';
import type { LayerLedConfig } from '../components/LedSettingsPopover';

function hexToScaledRgb(hex: string, brightnessPct: number): { r: number; g: number; b: number } {
  const clean = hex.replace(/^#/, '').trim();
  const valid = /^[0-9a-fA-F]{6}$/.test(clean) ? clean : '0051FF';
  const scale = Math.max(0, Math.min(100, brightnessPct)) / 100;
  return {
    r: Math.round(Number.parseInt(valid.slice(0, 2), 16) * scale),
    g: Math.round(Number.parseInt(valid.slice(2, 4), 16) * scale),
    b: Math.round(Number.parseInt(valid.slice(4, 6), 16) * scale),
  };
}

export interface UseDeviceSyncOptions {
  setActiveLayerIndex: Dispatch<SetStateAction<number>>;
  setActiveProfileIndex: Dispatch<SetStateAction<number>>;
  setLayerLedConfigs: Dispatch<
    SetStateAction<[LayerLedConfig, LayerLedConfig, LayerLedConfig, LayerLedConfig]>
  >;
  showToastRef: MutableRefObject<(msg: string) => void>;
}

/**
 * Manages QMK/VIA device connection, queued layer/profile slot switching, RGB hydration/sync, and status polling.
 */
export function useDeviceSync({
  setActiveLayerIndex,
  setActiveProfileIndex,
  setLayerLedConfigs,
  showToastRef,
}: UseDeviceSyncOptions) {
  const [deviceStatus, setDeviceStatus] = useState<QmkViaStatus>({ state: 'disconnected' });
  const [deviceActiveLayer, setDeviceActiveLayer] = useState<number>(0);
  const [deviceActiveProfileSlot, setDeviceActiveProfileSlot] = useState<number>(0);
  const [deviceSyncReady, setDeviceSyncReady] = useState(false);
  const [deviceSyncStatus, setDeviceSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const syncStatusTimerRef = useRef<number | null>(null);

  const triggerSyncFeedback = useCallback((status: 'syncing' | 'synced' | 'error') => {
    if (syncStatusTimerRef.current) window.clearTimeout(syncStatusTimerRef.current);
    setDeviceSyncStatus(status);
    if (status === 'synced') {
      syncStatusTimerRef.current = window.setTimeout(() => {
        setDeviceSyncStatus('idle');
      }, 1800);
    } else if (status === 'error') {
      syncStatusTimerRef.current = window.setTimeout(() => {
        setDeviceSyncStatus('idle');
      }, 3000);
    }
  }, []);

  const lastSyncedConfigKeyRef = useRef('');
  const syncedCheatProfilesRef = useRef<Record<number, ProfileData>>({});
  const [cheatSyncRevision, setCheatSyncRevision] = useState(0);
  const cheatSheetTriggersRef = useRef<ReturnType<typeof createCheatSheetTriggerHandler> | null>(null);
  if (!cheatSheetTriggersRef.current) {
    cheatSheetTriggersRef.current = createCheatSheetTriggerHandler((command, token) => {
      void window.electronAPI?.commandCheatSheet?.(command, token);
    });
  }

  const hydratedRgbConnectionRef = useRef<boolean>(false);

  const layerIntentRef = useRef<number | null>(null);
  const layerIntentSeqRef = useRef(0);
  const layerDrainRef = useRef<Promise<void> | null>(null);
  const deviceActiveLayerRef = useRef(0);
  const profileLayerCountRef = useRef(1);
  const profileIntentRef = useRef<number | null>(null);
  const profileIntentSeqRef = useRef(0);
  const profileDrainRef = useRef<Promise<void> | null>(null);
  const deviceActiveProfileSlotRef = useRef(0);
  const deviceStatusRef = useRef<QmkViaStatus>(deviceStatus);
  deviceStatusRef.current = deviceStatus;

  const applyHardwareLayer = useCallback((layer: number) => {
    const available = Math.max(1, Math.min(MAX_LAYER_COUNT, profileLayerCountRef.current));
    const reported = Math.min(MAX_LAYER_COUNT - 1, Math.max(0, Math.round(layer)));
    deviceActiveLayerRef.current = reported;
    setDeviceActiveLayer(reported);
    setActiveLayerIndex(Math.min(available - 1, reported));
  }, [setActiveLayerIndex]);

  const alignEditorToHardwareLayer = useCallback((layerCount: number) => {
    const available = Math.max(1, Math.min(MAX_LAYER_COUNT, layerCount));
    setActiveLayerIndex(Math.min(deviceActiveLayerRef.current, available - 1));
  }, [setActiveLayerIndex]);

  const requestHardwareLayer = useCallback(async (layer: number): Promise<boolean> => {
    const bridge = window.macropad;
    if (!bridge || deviceStatusRef.current.state !== 'connected') return false;
    const target = Math.min(MAX_LAYER_COUNT - 1, Math.max(0, Math.round(layer)));
    const seq = ++layerIntentSeqRef.current;
    layerIntentRef.current = target;

    let drain = layerDrainRef.current;
    if (!drain) {
      let finish!: () => void;
      drain = new Promise<void>((resolve) => { finish = resolve; });
      layerDrainRef.current = drain;
      const activeDrain = drain;
      void (async () => {
        try {
          while (layerIntentRef.current !== null) {
            const next = layerIntentRef.current;
            layerIntentRef.current = null;
            if (deviceStatusRef.current.state !== 'connected') return;
            if (deviceActiveLayerRef.current === next) continue;
            const result = await bridge.request({ cmd: 'select_layer', layer: next });
            if (deviceStatusRef.current.state !== 'connected') return;
            if (!result?.ok) return;
            if (typeof result.deviceActiveLayer === 'number') {
              applyHardwareLayer(result.deviceActiveLayer);
            }
          }
        } catch {
          // Transport failure: status listener drives the gate.
        } finally {
          layerIntentRef.current = null;
          if (layerDrainRef.current === activeDrain) layerDrainRef.current = null;
          finish();
        }
      })();
    }

    await drain;
    if (layerIntentSeqRef.current !== seq) return true;
    return deviceActiveLayerRef.current === target;
  }, [applyHardwareLayer]);

  const requestHardwareProfile = useCallback(async (slot: number): Promise<boolean> => {
    const bridge = window.macropad;
    if (!bridge || deviceStatusRef.current.state !== 'connected') return false;
    const target = Math.min(MAX_PROFILE_COUNT - 1, Math.max(0, Math.round(slot)));
    const seq = ++profileIntentSeqRef.current;
    profileIntentRef.current = target;

    let drain = profileDrainRef.current;
    if (!drain) {
      let finish!: () => void;
      drain = new Promise<void>((resolve) => { finish = resolve; });
      profileDrainRef.current = drain;
      const activeDrain = drain;
      void (async () => {
        try {
          while (profileIntentRef.current !== null) {
            const next = profileIntentRef.current;
            if (deviceStatusRef.current.state !== 'connected') return;
            if (deviceActiveProfileSlotRef.current === next) {
              profileIntentRef.current = null;
              continue;
            }
            const result = await bridge.request({
              cmd: 'select_profile',
              profileSlot: next,
              saveCurrentProfile: true,
            });
            if (deviceStatusRef.current.state !== 'connected') return;
            if (!result?.ok) return;
            if (typeof result.activeProfileSlot === 'number') {
              const confirmedSlot = Math.min(MAX_PROFILE_COUNT - 1, Math.max(0, result.activeProfileSlot));
              deviceActiveProfileSlotRef.current = confirmedSlot;
              setDeviceActiveProfileSlot(confirmedSlot);
            }
            if (typeof result.deviceActiveLayer === 'number') {
              applyHardwareLayer(result.deviceActiveLayer);
            }
            if (profileIntentRef.current === next) profileIntentRef.current = null;
          }
        } catch {
          // Transport failure: status listener drives the gate.
        } finally {
          profileIntentRef.current = null;
          if (profileDrainRef.current === activeDrain) profileDrainRef.current = null;
          finish();
        }
      })();
    }

    await drain;
    if (profileIntentSeqRef.current !== seq) return true;
    return deviceActiveProfileSlotRef.current === target;
  }, [applyHardwareLayer]);

  const selectProfileInApp = useCallback((idx: number, layerCount: number) => {
    setActiveProfileIndex(idx);
    alignEditorToHardwareLayer(layerCount);
    void requestHardwareProfile(idx);
  }, [setActiveProfileIndex, alignEditorToHardwareLayer, requestHardwareProfile]);

  const hydrateRgbFromDevice = useCallback((remoteRgb: DeviceRgbConfig) => {
    const modeMap = ['Off', 'Solid', 'Rainbow', 'Breath'] as const;
    setLayerLedConfigs((prev) =>
      prev.map((currentCfg, idx) => {
        const c = remoteRgb.layerColors[idx];
        const rawMode = remoteRgb.layerModes?.[idx];
        const preset =
          rawMode !== undefined && rawMode >= 0 && rawMode <= 3
            ? modeMap[rawMode]
            : remoteRgb.enabled
              ? 'Solid'
              : 'Off';
        const rawSpeed = remoteRgb.layerSpeeds?.[idx];
        const speed =
          typeof rawSpeed === 'number' && rawSpeed >= 0 && rawSpeed <= 100
            ? rawSpeed
            : currentCfg.speed;
        if (!c) {
          return { ...currentCfg, preset, speed };
        }
        const maxChannel = Math.max(c.r, c.g, c.b);
        if (maxChannel === 0) {
          return {
            ...currentCfg,
            preset,
            speed,
            light: preset === 'Off' ? currentCfg.light : 0,
          };
        }
        const scale = 255 / maxChannel;
        const nr = Math.min(255, Math.round(c.r * scale));
        const ng = Math.min(255, Math.round(c.g * scale));
        const nb = Math.min(255, Math.round(c.b * scale));
        const colorHex = `#${nr.toString(16).padStart(2, '0')}${ng.toString(16).padStart(2, '0')}${nb.toString(16).padStart(2, '0')}`.toUpperCase();
        const rNorm = nr / 255;
        const gNorm = ng / 255;
        const bNorm = nb / 255;
        const cMin = Math.min(rNorm, gNorm, bNorm);
        const delta = 1 - cMin;
        let hue = currentCfg.hue;
        if (delta > 0.0001) {
          if (rNorm === 1) hue = Math.round(((gNorm - bNorm) / delta) * 60);
          else if (gNorm === 1) hue = Math.round((((bNorm - rNorm) / delta) + 2) * 60);
          else hue = Math.round((((rNorm - gNorm) / delta) + 4) * 60);
          if (hue < 0) hue += 360;
        }
        return {
          ...currentCfg,
          preset,
          speed,
          light: Math.round((maxChannel / 255) * 100),
          hue,
          colorHex,
        };
      }) as [LayerLedConfig, LayerLedConfig, LayerLedConfig, LayerLedConfig]
    );
  }, [setLayerLedConfigs]);

  const applyConnectedStatus = useCallback((status: QmkViaStatus) => {
    deviceStatusRef.current = status;
    setDeviceStatus(status);
    if (status.state !== 'connected') {
      layerIntentRef.current = null;
    }
    if (typeof status.deviceActiveLayer === 'number') {
      applyHardwareLayer(status.deviceActiveLayer);
    }
    if (typeof status.activeProfileSlot === 'number') {
      const slot = Math.min(MAX_PROFILE_COUNT - 1, Math.max(0, status.activeProfileSlot));
      if (slot !== deviceActiveProfileSlotRef.current) cheatSheetTriggersRef.current?.cancel();
      deviceActiveProfileSlotRef.current = slot;
      setDeviceActiveProfileSlot(slot);
    }
    if (status.state !== 'connected') {
      hydratedRgbConnectionRef.current = false;
      return;
    }
    if (status.rgbConfig && !hydratedRgbConnectionRef.current) {
      hydratedRgbConnectionRef.current = true;
      hydrateRgbFromDevice(status.rgbConfig);
    }
  }, [hydrateRgbFromDevice, applyHardwareLayer]);

  useEffect(() => {
    const bridge = window.macropad;
    if (!bridge) {
      applyConnectedStatus({ state: 'unavailable', error: 'QMK/VIA device bridge is unavailable' });
      return;
    }

    let active = true;
    const unsubscribe = bridge.onStatus((status) => {
      if (!active) return;
      applyConnectedStatus(status);
    });
    void bridge.getStatus().then((status) => {
      if (!active) return;
      applyConnectedStatus(status);
    });

    const rescan = setInterval(() => {
      if (!active) return;
      const state = deviceStatusRef.current.state;
      if (state === 'connected' || state === 'connecting' || state === 'unavailable') return;
      void bridge.getStatus().then((status) => {
        if (active) applyConnectedStatus(status);
      });
    }, 2000);

    return () => {
      active = false;
      clearInterval(rescan);
      unsubscribe();
    };
  }, [applyConnectedStatus]);

  const syncRgbConfigsToDevice = useCallback((
    configs: [LayerLedConfig, LayerLedConfig, LayerLedConfig, LayerLedConfig],
    persist: boolean
  ) => {
    const bridge = window.macropad;
    if (!bridge || deviceStatusRef.current.state !== 'connected') return;
    const modeLookup: Record<LayerLedConfig['preset'], number> = {
      Off: 0,
      Solid: 1,
      Rainbow: 2,
      Breath: 3,
    };
    const anyEnabled = configs.some((c) => c.preset !== 'Off');
    void bridge
      .request({
        cmd: 'set_rgb_config',
        rgbConfig: {
          enabled: anyEnabled,
          persist,
          layerColors: [
            configs[0].preset === 'Off' ? { r: 0, g: 0, b: 0 } : hexToScaledRgb(configs[0].colorHex, configs[0].light),
            configs[1].preset === 'Off' ? { r: 0, g: 0, b: 0 } : hexToScaledRgb(configs[1].colorHex, configs[1].light),
            configs[2].preset === 'Off' ? { r: 0, g: 0, b: 0 } : hexToScaledRgb(configs[2].colorHex, configs[2].light),
            configs[3].preset === 'Off' ? { r: 0, g: 0, b: 0 } : hexToScaledRgb(configs[3].colorHex, configs[3].light),
          ],
          layerModes: [
            modeLookup[configs[0].preset],
            modeLookup[configs[1].preset],
            modeLookup[configs[2].preset],
            modeLookup[configs[3].preset],
          ],
          layerSpeeds: [
            configs[0].speed,
            configs[1].speed,
            configs[2].speed,
            configs[3].speed,
          ],
        },
      })
      .catch(() => undefined);
  }, []);

  const handleToggleDeviceConnection = useCallback(async () => {
    const bridge = window.macropad;
    if (!bridge) {
      showToastRef.current('QMK/VIA device bridge is unavailable');
      return;
    }

    if (deviceStatusRef.current.state === 'connected') {
      await bridge.disconnect();
      applyConnectedStatus({ state: 'disconnected' });
      return;
    }

    try {
      const nextStatus = await bridge.connect();
      applyConnectedStatus(nextStatus);
      if (nextStatus.state !== 'connected' && nextStatus.error) {
        showToastRef.current(nextStatus.error);
      }
    } catch (error) {
      showToastRef.current(error instanceof Error ? error.message : String(error));
    }
  }, [applyConnectedStatus, showToastRef]);

  return {
    deviceStatus,
    deviceStatusRef,
    deviceActiveLayer,
    deviceActiveProfileSlot,
    setDeviceActiveProfileSlot,
    deviceSyncReady,
    setDeviceSyncReady,
    deviceSyncStatus,
    triggerSyncFeedback,
    lastSyncedConfigKeyRef,
    syncedCheatProfilesRef,
    cheatSyncRevision,
    setCheatSyncRevision,
    cheatSheetTriggersRef,
    layerIntentRef,
    profileIntentRef,
    deviceActiveLayerRef,
    deviceActiveProfileSlotRef,
    profileLayerCountRef,
    applyHardwareLayer,
    alignEditorToHardwareLayer,
    requestHardwareLayer,
    requestHardwareProfile,
    selectProfileInApp,
    hydrateRgbFromDevice,
    syncRgbConfigsToDevice,
    applyConnectedStatus,
    handleToggleDeviceConnection,
  };
}

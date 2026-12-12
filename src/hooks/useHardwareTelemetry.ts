import { useCallback, useEffect, useRef, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import { createHardwareTriggerController, type SimulationAction } from '../actionExecution';
import { cheatSheetCommand, cheatSheetSnapshot } from '../cheatSheet';
import { GRID_MACRO_ENCODER_SLOT } from '../deviceLayout';
import type { KeySlotId, ProfileData } from '../presetLibrary';
import { MAX_PROFILE_COUNT } from '../profileFiles';
import type {
  DeviceLayerStateEvent,
  DeviceRgbConfig,
  DeviceRgbStateEvent,
  HardwareMatrixEvent,
  HardwareTriggerEvent,
  QmkViaStatus,
} from '../qmkViaBridge';

function isRecordValue(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export interface UseHardwareTelemetryOptions {
  profiles: ProfileData[];
  activeProfileIndex: number;
  currentProfile: ProfileData;
  deviceStatus: QmkViaStatus;
  deviceActiveLayer: number;
  rotaryAcceleration: boolean;
  rotaryStepMultiplier: number;
  setActiveProfileIndex: Dispatch<SetStateAction<number>>;
  setEncoderAngle: Dispatch<SetStateAction<number>>;
  setActivePressedSlot: Dispatch<SetStateAction<string | null>>;
  setDeviceActiveProfileSlot: Dispatch<SetStateAction<number>>;
  setDeviceSyncReady: Dispatch<SetStateAction<boolean>>;
  setActiveNav: Dispatch<SetStateAction<'Keymap' | 'Preset' | 'Settings'>>;
  profileLayerCountRef: MutableRefObject<number>;
  profileIntentRef: MutableRefObject<number | null>;
  deviceActiveLayerRef: MutableRefObject<number>;
  deviceActiveProfileSlotRef: MutableRefObject<number>;
  lastSyncedConfigKeyRef: MutableRefObject<string>;
  syncedCheatProfilesRef: MutableRefObject<Record<number, ProfileData>>;
  cheatSheetTriggersRef: MutableRefObject<{
    handle: (slotId: string, pressed: boolean, binding?: string) => boolean;
    cancel: () => void;
  } | null>;
  multiActionCalibrationRef?: MutableRefObject<{
    tappingTermMs: number;
    holdThresholdMs: number;
  }>;
  calibrationEventHandlerRef?: MutableRefObject<
    ((slotId: string, pressed: boolean) => void) | null
  >;
  hydrateRgbFromDevice: (rgbConfig: DeviceRgbConfig) => void;
  applyHardwareLayer: (layerIndex: number) => void;
  requestHardwareLayer: (layerIndex: number) => Promise<boolean> | Promise<void> | void;
  selectProfileInApp: (targetProfile: number, layerCount: number) => void;
  showToast: (message: string) => void;
}

export function useHardwareTelemetry({
  profiles,
  activeProfileIndex,
  currentProfile,
  deviceStatus,
  deviceActiveLayer,
  rotaryAcceleration,
  rotaryStepMultiplier,
  setActiveProfileIndex,
  setEncoderAngle,
  setActivePressedSlot,
  setDeviceActiveProfileSlot,
  setDeviceSyncReady,
  setActiveNav,
  profileLayerCountRef,
  profileIntentRef,
  deviceActiveLayerRef,
  deviceActiveProfileSlotRef,
  lastSyncedConfigKeyRef,
  syncedCheatProfilesRef,
  cheatSheetTriggersRef,
  multiActionCalibrationRef,
  calibrationEventHandlerRef,
  hydrateRgbFromDevice,
  applyHardwareLayer,
  requestHardwareLayer,
  selectProfileInApp,
  showToast,
}: UseHardwareTelemetryOptions) {
  const rotaryVisualTimerRef = useRef<number | null>(null);
  const keyPressTimersRef = useRef<Record<string, number>>({});
  const keyReleaseTimersRef = useRef<Record<string, number>>({});
  const lastRotaryTickRef = useRef<{ time: number; dir: string }>({ time: 0, dir: '' });

  const getRotaryStepCount = useCallback(
    (subAction: 'cw' | 'ccw') => {
      const baseMult = rotaryStepMultiplier || 1;
      if (!rotaryAcceleration) return baseMult;

      const now = Date.now();
      const delta = now - lastRotaryTickRef.current.time;
      const sameDir = lastRotaryTickRef.current.dir === subAction;
      lastRotaryTickRef.current = { time: now, dir: subAction };

      if (!sameDir || delta > 250) {
        return baseMult;
      }
      if (delta <= 35) return Math.max(baseMult, 6);
      if (delta <= 70) return Math.max(baseMult, 4);
      if (delta <= 140) return Math.max(baseMult, 2);
      return baseMult;
    },
    [rotaryAcceleration, rotaryStepMultiplier]
  );

  // Listen for physical device layer changes and hardware host-action triggers
  useEffect(() => {
    const bridge = window.macropad;
    if (!bridge) return;

    const triggerController = createHardwareTriggerController(
      (targetLayer) => {
        if (targetLayer >= currentProfile.layers.length) return false;
        void requestHardwareLayer(targetLayer);
      },
      showToast,
      window,
      undefined,
      (targetProfile) => {
        if (!profiles[targetProfile]) return false;
        selectProfileInApp(targetProfile, profiles[targetProfile].layers.length);
      },
      () => multiActionCalibrationRef?.current
    );

    const flashHardwareSlot = (slotId: string, pressed: boolean) => {
      const now = Date.now();
      if (slotId === 'cw' || slotId === 'ccw') {
        setEncoderAngle((prev) =>
          slotId === 'cw' ? (prev + 30) % 360 : (prev - 30 + 360) % 360
        );
        setActivePressedSlot(slotId);
        if (rotaryVisualTimerRef.current) {
          window.clearTimeout(rotaryVisualTimerRef.current);
        }
        rotaryVisualTimerRef.current = window.setTimeout(() => {
          setActivePressedSlot((current) =>
            current === 'cw' || current === 'ccw' ? null : current
          );
        }, 160);
      } else if (pressed) {
        if (keyReleaseTimersRef.current[slotId]) {
          window.clearTimeout(keyReleaseTimersRef.current[slotId]);
          delete keyReleaseTimersRef.current[slotId];
        }
        keyPressTimersRef.current[slotId] = now;
        setActivePressedSlot(slotId);
      } else {
        if (keyReleaseTimersRef.current[slotId]) {
          window.clearTimeout(keyReleaseTimersRef.current[slotId]);
          delete keyReleaseTimersRef.current[slotId];
        }
        const pressedAt = keyPressTimersRef.current[slotId] || 0;
        const elapsed = now - pressedAt;
        const remaining = Math.max(0, 140 - elapsed);
        if (remaining > 0) {
          keyReleaseTimersRef.current[slotId] = window.setTimeout(() => {
            delete keyReleaseTimersRef.current[slotId];
            setActivePressedSlot((current) => (current === slotId ? null : current));
          }, remaining);
        } else {
          setActivePressedSlot((current) => (current === slotId ? null : current));
        }
      }
    };

    const unsubscribe = bridge.onEvent((rawEvent) => {
      if (!isRecordValue(rawEvent)) return;
      if (rawEvent.type === 'matrix_state') {
        const mat = rawEvent as unknown as HardwareMatrixEvent;
        flashHardwareSlot(mat.slotId, mat.pressed);
        if (
          calibrationEventHandlerRef?.current &&
          mat.slotId !== 'cw' &&
          mat.slotId !== 'ccw'
        ) {
          calibrationEventHandlerRef.current(mat.slotId, mat.pressed);
        }
        return;
      }
      if (rawEvent.type === 'rgb_state') {
        const rgbEvent = rawEvent as unknown as DeviceRgbStateEvent;
        if (rgbEvent.rgbConfig) hydrateRgbFromDevice(rgbEvent.rgbConfig);
        return;
      }
      if (rawEvent.type === 'layer_state') {
        const layerEvent = rawEvent as unknown as DeviceLayerStateEvent;
        if (
          typeof layerEvent.activeProfileSlot === 'number' &&
          profiles[layerEvent.activeProfileSlot]
        ) {
          profileLayerCountRef.current =
            profiles[layerEvent.activeProfileSlot].layers.length;
        }
        if (typeof layerEvent.deviceActiveLayer === 'number') {
          applyHardwareLayer(layerEvent.deviceActiveLayer);
        }
        if (typeof layerEvent.activeProfileSlot === 'number') {
          const reportedSlot = Math.min(
            MAX_PROFILE_COUNT - 1,
            Math.max(0, layerEvent.activeProfileSlot)
          );
          if (reportedSlot !== deviceActiveProfileSlotRef.current) {
            cheatSheetTriggersRef.current?.cancel();
          }
          deviceActiveProfileSlotRef.current = reportedSlot;
          setDeviceActiveProfileSlot(reportedSlot);
        }
        if (
          profileIntentRef.current === null &&
          typeof layerEvent.activeProfileSlot === 'number' &&
          layerEvent.activeProfileSlot >= 0 &&
          layerEvent.activeProfileSlot < profiles.length &&
          layerEvent.activeProfileSlot !== activeProfileIndex
        ) {
          const targetSlot = layerEvent.activeProfileSlot;
          setActiveProfileIndex(targetSlot);
          showToast(
            `Switched to ${profiles[targetSlot]?.name || `Profile ${targetSlot + 1}`} from device`
          );
        }
        return;
      }
      if (rawEvent.type === 'hardware_trigger') {
        const trig = rawEvent as unknown as HardwareTriggerEvent;
        flashHardwareSlot(trig.slotId, trig.pressed);
        if (
          calibrationEventHandlerRef?.current &&
          trig.slotId !== 'cw' &&
          trig.slotId !== 'ccw'
        ) {
          calibrationEventHandlerRef.current(trig.slotId, trig.pressed);
          return;
        }
        if (!trig.pressed && cheatSheetTriggersRef.current?.handle(trig.slotId, false)) {
          return;
        }
        const syncedProfile = syncedCheatProfilesRef.current[trig.profileSlot];
        const activeProf = syncedProfile ?? profiles[trig.profileSlot];
        if (!activeProf) return;
        const targetLayer =
          activeProf.layers[trig.layer] ??
          activeProf.layers[deviceActiveLayer] ??
          activeProf.layers[0];
        if (!targetLayer) return;
        let assignment: SimulationAction | undefined;
        if (trig.slotId === 'cw' || trig.slotId === 'press' || trig.slotId === 'ccw') {
          const dial = targetLayer[GRID_MACRO_ENCODER_SLOT];
          assignment = dial?.encoderActions?.[trig.slotId];
          if ((trig.slotId === 'cw' || trig.slotId === 'ccw') && trig.pressed && assignment) {
            const steps = getRotaryStepCount(trig.slotId);
            for (let i = 0; i < steps; i++) {
              triggerController.handleSlotEvent(trig.slotId, true, assignment);
              triggerController.handleSlotEvent(trig.slotId, false, assignment);
            }
            return;
          }
        } else {
          const keyEntry = targetLayer[trig.slotId as KeySlotId];
          if (keyEntry) {
            assignment = { ...keyEntry, id: keyEntry.actionId };
          }
        }
        if (cheatSheetCommand(assignment?.binding)) {
          if (!syncedProfile) return;
          if (trig.pressed) {
            void window.electronAPI?.updateCheatSheet?.(
              cheatSheetSnapshot(syncedProfile, deviceActiveLayerRef.current)
            );
          }
        }
        if (
          cheatSheetTriggersRef.current?.handle(
            trig.slotId,
            trig.pressed,
            assignment?.binding
          )
        ) {
          return;
        }
        triggerController.handleSlotEvent(trig.slotId, trig.pressed, assignment);
      }
    });

    return () => {
      unsubscribe();
      triggerController.cancelAll();
    };
  }, [
    profiles,
    activeProfileIndex,
    currentProfile,
    deviceActiveLayer,
    hydrateRgbFromDevice,
    applyHardwareLayer,
    requestHardwareLayer,
    selectProfileInApp,
    getRotaryStepCount,
    showToast,
  ]);

  // Listen for native Electron menu hardware actions when running inside desktop shell
  useEffect(() => {
    const api = window.electronAPI;
    if (!api) return;
    const offSync = api.onHardwareSync?.(() => {
      lastSyncedConfigKeyRef.current = '';
      setDeviceSyncReady((ready) => ready);
      showToast(
        deviceStatus.state === 'connected'
          ? 'Syncing active profile to RP2040-Zero...'
          : 'Connect Grid Macro 1 via QMK/VIA to sync'
      );
    });
    const offModal = api.onOpenHardwareModal?.(() => {
      setActiveNav('Settings');
    });
    return () => {
      if (typeof offSync === 'function') offSync();
      if (typeof offModal === 'function') offModal();
    };
  }, [deviceStatus.state, lastSyncedConfigKeyRef, setDeviceSyncReady, setActiveNav, showToast]);

  return { getRotaryStepCount };
}

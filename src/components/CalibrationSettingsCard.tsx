import React, { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
import {
  DEFAULT_MULTI_ACTION_CALIBRATION,
  type MultiActionCalibrationSettings,
} from '../appSettings';
import {
  computeCalibrationFromGestures,
  computeRobustGestureAverage,
  type CalibrationGestureMode,
} from '../multiActionCalibration';
import { SettingsInfoTooltip } from './SettingsRuleControls';

const GESTURE_OPTIONS: Array<{
  id: CalibrationGestureMode;
  label: string;
  hint: string;
}> = [
  {
    id: 'tap',
    label: 'Tap',
    hint: 'Tap any key on your macropad once (or click here)',
  },
  {
    id: 'doubleTap',
    label: 'Double Tap',
    hint: 'Double-tap a key on your macropad (or click here twice)',
  },
  {
    id: 'tapAndHold',
    label: 'Tap + Hold',
    hint: 'Tap a key once, then press and hold it',
  },
  {
    id: 'hold',
    label: 'Hold',
    hint: 'Press and hold a key on your macropad, then release',
  },
];

export interface CalibrationSettingsCardProps {
  calibration: MultiActionCalibrationSettings;
  deviceConnected: boolean;
  deviceName?: string;
  deviceActiveLayer?: number;
  calibrationEventHandlerRef: MutableRefObject<
    ((slotId: string, pressed: boolean) => void) | null
  >;
  onChange: (next: MultiActionCalibrationSettings) => void;
}

export function CalibrationSettingsCard({
  calibration,
  deviceConnected,
  deviceName,
  deviceActiveLayer = 0,
  calibrationEventHandlerRef,
  onChange,
}: CalibrationSettingsCardProps) {
  const [activeMode, setActiveMode] = useState<CalibrationGestureMode | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [isPressedVisual, setIsPressedVisual] = useState(false);
  const samplesRef = useRef<Record<CalibrationGestureMode, number[]>>({
    tap: [],
    doubleTap: [],
    tapAndHold: [],
    hold: [],
  });
  const calibrationLockQueueRef = useRef<Promise<void>>(Promise.resolve());

  const calibrationRef = useRef(calibration);
  calibrationRef.current = calibration;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const captureRef = useRef<{
    pressStartAt: number | null;
    firstPressAt: number | null;
    secondPressAt: number | null;
    pendingGapMs: number | null;
    step: 'idle' | 'first_down' | 'waiting_second' | 'second_down';
  }>({
    pressStartAt: null,
    firstPressAt: null,
    secondPressAt: null,
    pendingGapMs: null,
    step: 'idle',
  });

  const resetCaptureState = useCallback(() => {
    captureRef.current = {
      pressStartAt: null,
      firstPressAt: null,
      secondPressAt: null,
      pendingGapMs: null,
      step: 'idle',
    };
    setIsPressedVisual(false);
  }, []);

  const commitMeasurement = useCallback(
    (patch: Partial<MultiActionCalibrationSettings>, message: string) => {
      const merged = {
        ...calibrationRef.current,
        ...patch,
      };
      const { tappingTermMs, holdThresholdMs } = computeCalibrationFromGestures(merged);
      const next: MultiActionCalibrationSettings = {
        ...merged,
        tappingTermMs,
        holdThresholdMs,
      };
      onChangeRef.current(next);
      setStatusMessage(message);
    },
    []
  );

  const handleGestureEdge = useCallback(
    (_slotId: string, pressed: boolean) => {
      if (!activeMode) return;
      const now = performance.now();
      const cap = captureRef.current;
      setIsPressedVisual(pressed);

      if (activeMode === 'tap') {
        if (pressed) {
          cap.pressStartAt = now;
          setStatusMessage('Release to measure tap...');
        } else if (cap.pressStartAt !== null) {
          const duration = Math.max(15, Math.round(now - cap.pressStartAt));
          cap.pressStartAt = null;
          const nextSamples = [...samplesRef.current.tap, duration].slice(-5);
          samplesRef.current.tap = nextSamples;
          const avg = computeRobustGestureAverage(nextSamples) ?? duration;
          commitMeasurement(
            { tapDurationMs: avg },
            `Calibrated Tap: ${avg} ms (${nextSamples.length}/3 samples)`
          );
        }
        return;
      }

      if (activeMode === 'hold') {
        if (pressed) {
          cap.pressStartAt = now;
          setStatusMessage('Keep holding, then release...');
        } else if (cap.pressStartAt !== null) {
          const duration = Math.max(15, Math.round(now - cap.pressStartAt));
          cap.pressStartAt = null;
          const nextSamples = [...samplesRef.current.hold, duration].slice(-5);
          samplesRef.current.hold = nextSamples;
          const avg = computeRobustGestureAverage(nextSamples) ?? duration;
          commitMeasurement(
            { holdDurationMs: avg },
            `Calibrated Hold: ${avg} ms (${nextSamples.length}/3 samples)`
          );
        }
        return;
      }

      if (activeMode === 'doubleTap' || activeMode === 'tapAndHold') {
        if (pressed) {
          const stale =
            cap.firstPressAt !== null && now - cap.firstPressAt > 1200;
          if (cap.step === 'idle' || cap.step === 'second_down' || stale) {
            cap.firstPressAt = now;
            cap.secondPressAt = null;
            cap.pendingGapMs = null;
            cap.step = 'first_down';
            setStatusMessage(
              activeMode === 'doubleTap' ? 'Tap once more...' : 'Now press and hold...'
            );
          } else if (cap.step === 'waiting_second' && cap.firstPressAt !== null) {
            cap.secondPressAt = now;
            cap.pendingGapMs = Math.max(15, Math.round(now - cap.firstPressAt));
            cap.step = 'second_down';
            if (activeMode === 'tapAndHold') {
              setStatusMessage('Hold, then release...');
            }
          }
        } else {
          if (cap.step === 'first_down') {
            cap.step = 'waiting_second';
          } else if (cap.step === 'second_down') {
            const gap = cap.pendingGapMs ?? 160;
            const secondHold =
              cap.secondPressAt !== null ? Math.max(15, Math.round(now - cap.secondPressAt)) : 0;
            cap.step = 'idle';
            cap.firstPressAt = null;
            cap.secondPressAt = null;
            cap.pendingGapMs = null;

            if (activeMode === 'doubleTap') {
              const nextSamples = [...samplesRef.current.doubleTap, gap].slice(-5);
              samplesRef.current.doubleTap = nextSamples;
              const avg = computeRobustGestureAverage(nextSamples) ?? gap;
              commitMeasurement(
                { doubleTapGapMs: avg },
                `Calibrated Double Tap gap: ${avg} ms (${nextSamples.length}/3 samples)`
              );
            } else {
              const nextSamples = [...samplesRef.current.tapAndHold, gap].slice(-5);
              samplesRef.current.tapAndHold = nextSamples;
              const avg = computeRobustGestureAverage(nextSamples) ?? gap;
              commitMeasurement(
                {
                  tapAndHoldGapMs: avg,
                  ...(secondHold >= 180 ? { holdDurationMs: secondHold } : {}),
                },
                `Calibrated Tap + Hold: ${avg} ms gap (${nextSamples.length}/3 samples)`
              );
            }
          }
        }
      }
    },
    [activeMode, commitMeasurement]
  );

  useEffect(() => {
    if (!activeMode) {
      calibrationEventHandlerRef.current = null;
      return;
    }
    calibrationEventHandlerRef.current = handleGestureEdge;
    return () => {
      calibrationEventHandlerRef.current = null;
    };
  }, [activeMode, handleGestureEdge, calibrationEventHandlerRef]);

  const isCalibrating = activeMode !== null;

  useEffect(() => {
    if (!isCalibrating || !deviceConnected) return;
    const bridge = window.macropad;
    if (!bridge?.request) return;
    calibrationLockQueueRef.current = calibrationLockQueueRef.current
      .then(async () => {
        await bridge.request({
          cmd: 'set_calibration_mode',
          enabled: true,
          layer: deviceActiveLayer,
        });
      })
      .catch(() => undefined);
    return () => {
      calibrationLockQueueRef.current = calibrationLockQueueRef.current
        .then(async () => {
          await bridge.request({
            cmd: 'set_calibration_mode',
            enabled: false,
          });
        })
        .catch(() => undefined);
    };
  }, [isCalibrating, deviceConnected, deviceActiveLayer]);

  const selectMode = (mode: CalibrationGestureMode) => {
    resetCaptureState();
    setStatusMessage('');
    setActiveMode((prev) => (prev === mode ? null : mode));
  };

  const handleNext = () => {
    resetCaptureState();
    setStatusMessage('');
    if (!activeMode) {
      setActiveMode('tap');
      return;
    }
    const idx = GESTURE_OPTIONS.findIndex((g) => g.id === activeMode);
    if (idx >= 0 && idx < GESTURE_OPTIONS.length - 1) {
      setActiveMode(GESTURE_OPTIONS[idx + 1].id);
    } else {
      setActiveMode(null);
    }
  };

  const handleReset = () => {
    resetCaptureState();
    samplesRef.current = { tap: [], doubleTap: [], tapAndHold: [], hold: [] };
    setStatusMessage('Reset to default timings');
    onChange({ ...DEFAULT_MULTI_ACTION_CALIBRATION });
  };

  const getMeasuredBadge = (mode: CalibrationGestureMode): string | null => {
    if (mode === 'tap' && calibration.tapDurationMs !== null) {
      return `${calibration.tapDurationMs}ms`;
    }
    if (mode === 'doubleTap' && calibration.doubleTapGapMs !== null) {
      return `${calibration.doubleTapGapMs}ms`;
    }
    if (mode === 'tapAndHold' && calibration.tapAndHoldGapMs !== null) {
      return `${calibration.tapAndHoldGapMs}ms`;
    }
    if (mode === 'hold' && calibration.holdDurationMs !== null) {
      return `${calibration.holdDurationMs}ms`;
    }
    return null;
  };

  const activeOption = GESTURE_OPTIONS.find((g) => g.id === activeMode) ?? null;

  return (
    <section
      aria-label="Calibration"
      className="bg-[#e3e3e3] dark:bg-[#18181b] dark:border dark:border-white/10 rounded-[16px] px-[16px] py-[14px]"
    >
      <div className="flex items-center justify-between gap-[10px] mb-[12px]">
        <div className="flex items-center gap-[5px]">
          <h2 className="text-[13px] font-medium text-[#333] dark:text-neutral-200">
            Calibration
          </h2>
          <SettingsInfoTooltip
            title="Multi-Action Calibration"
            description="Select Tap, Double Tap, Tap + Hold, or Hold and perform it on your macropad. NODE studio measures and saves your personal timing automatically."
          />
        </div>
        <span className="text-[10px] font-medium text-[#666] dark:text-neutral-400">
          Tap {calibration.tappingTermMs}ms · Hold {calibration.holdThresholdMs}ms
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-[6px]">
        {GESTURE_OPTIONS.map((option) => {
          const isSelected = activeMode === option.id;
          const badge = getMeasuredBadge(option.id);
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => selectMode(option.id)}
              className={`h-[30px] px-[8px] rounded-[10px] border text-[10.5px] font-medium flex items-center justify-center gap-[4px] transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[#0051ff] border-[#0051ff] text-white'
                  : 'bg-white dark:bg-neutral-900 border-[#d4d4d8] dark:border-neutral-700 text-[#333] dark:text-neutral-200 hover:border-[#0051ff] dark:hover:border-[#0051ff]'
              }`}
            >
              <span>{option.label}</span>
              {badge && (
                <span
                  className={`text-[9px] ${
                    isSelected ? 'text-white/85' : 'text-[#0051ff] dark:text-[#60a5fa]'
                  }`}
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {activeOption && (
        <div className="mt-[10px] pt-[10px] border-t border-black/10 dark:border-white/10 space-y-[8px]">
          <button
            type="button"
            aria-label={`Calibration capture pad for ${activeOption.label}`}
            onPointerDown={() => handleGestureEdge('pad', true)}
            onPointerUp={() => handleGestureEdge('pad', false)}
            className={`w-full rounded-[12px] border px-[12px] py-[11px] text-center transition-colors cursor-pointer ${
              isPressedVisual
                ? 'bg-[#0051ff]/15 border-[#0051ff] text-[#0051ff] dark:text-white'
                : 'bg-white dark:bg-neutral-900 border-[#d4d4d8] dark:border-neutral-700 text-[#333] dark:text-neutral-200'
            }`}
          >
            <div className="text-[11px] font-medium">
              {statusMessage || activeOption.hint}
            </div>
            <div className="mt-[2px] text-[9.5px] text-[#777] dark:text-neutral-400">
              {deviceConnected
                ? `Listening on ${deviceName || 'macropad'} (actions paused while calibrating)`
                : 'Click/hold here to calibrate without a connected macropad'}
            </div>
          </button>

          <div className="flex items-center justify-between gap-[8px]">
            <button
              type="button"
              onClick={handleReset}
              className="h-[24px] px-[10px] rounded-full text-[10px] font-medium text-[#666] dark:text-neutral-400 hover:text-[#111] dark:hover:text-white transition-colors cursor-pointer"
            >
              Reset
            </button>
            <div className="flex items-center gap-[6px]">
              <button
                type="button"
                onClick={() => {
                  resetCaptureState();
                  setActiveMode(null);
                }}
                className="h-[24px] px-[10px] rounded-full bg-white dark:bg-neutral-900 border border-[#d4d4d8] dark:border-neutral-700 text-[10px] font-medium text-[#333] dark:text-neutral-200 hover:border-[#0051ff] transition-colors cursor-pointer"
              >
                Done
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="h-[24px] px-[12px] rounded-full bg-[#0051ff] text-white text-[10px] font-medium hover:bg-[#0044d6] transition-colors cursor-pointer"
              >
                {activeMode === 'hold' ? 'Finish' : 'Next'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

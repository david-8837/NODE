export interface CalibrationSample {
  pressDurationMs: number;
  gapFromPreviousMs?: number;
}

export const MIN_TAPPING_TERM_MS = 120;
export const MAX_TAPPING_TERM_MS = 450;

export const TAPPING_TERM_PRESETS = [
  { label: 'Fast', ms: 150 },
  { label: 'Balanced', ms: 200 },
  { label: 'Relaxed', ms: 280 },
] as const;

function roundToNearest5(value: number): number {
  return Math.round(value / 5) * 5;
}

/**
 * Recommends a comfortable tappingTermMs from measured tap press durations
 * and double-tap inter-press gaps. Adds a safety margin so normal taps do not
 * register as holds and natural double-taps are not split into single taps.
 */
export function computeRecommendedTappingTerm(samples: CalibrationSample[]): {
  recommendedMs: number;
  maxTapDurationMs: number | null;
  maxDoubleTapGapMs: number | null;
} {
  const tapDurations = samples
    .map((s) => s.pressDurationMs)
    .filter((ms) => Number.isFinite(ms) && ms > 0 && ms < 400);

  const doubleTapGaps = samples
    .map((s) => s.gapFromPreviousMs)
    .filter((ms): ms is number => typeof ms === 'number' && Number.isFinite(ms) && ms > 0 && ms <= 600);

  if (tapDurations.length === 0 && doubleTapGaps.length === 0) {
    return {
      recommendedMs: 200,
      maxTapDurationMs: null,
      maxDoubleTapGapMs: null,
    };
  }

  const maxTapDurationMs = tapDurations.length > 0 ? Math.max(...tapDurations) : null;
  const maxDoubleTapGapMs = doubleTapGaps.length > 0 ? Math.max(...doubleTapGaps) : null;

  const fromTap = maxTapDurationMs !== null ? maxTapDurationMs + 55 : 0;
  const fromGap = maxDoubleTapGapMs !== null ? maxDoubleTapGapMs + 45 : 0;
  const raw = Math.max(fromTap, fromGap, MIN_TAPPING_TERM_MS);
  const clamped = Math.min(MAX_TAPPING_TERM_MS, Math.max(MIN_TAPPING_TERM_MS, roundToNearest5(raw)));

  return {
    recommendedMs: clamped,
    maxTapDurationMs: maxTapDurationMs !== null ? Math.round(maxTapDurationMs) : null,
    maxDoubleTapGapMs: maxDoubleTapGapMs !== null ? Math.round(maxDoubleTapGapMs) : null,
  };
}

export type CalibrationGestureMode = 'tap' | 'doubleTap' | 'tapAndHold' | 'hold';

export interface GestureCalibrationMeasurements {
  tapDurationMs: number | null;
  doubleTapGapMs: number | null;
  tapAndHoldGapMs: number | null;
  holdDurationMs: number | null;
}

export function computeCalibrationFromGestures(
  measurements: GestureCalibrationMeasurements
): {
  tappingTermMs: number;
  holdThresholdMs: number;
} {
  const fromTap =
    typeof measurements.tapDurationMs === 'number' && measurements.tapDurationMs > 0
      ? measurements.tapDurationMs + 55
      : 0;
  const fromDoubleTap =
    typeof measurements.doubleTapGapMs === 'number' && measurements.doubleTapGapMs > 0
      ? measurements.doubleTapGapMs + 45
      : 0;
  const fromTapHold =
    typeof measurements.tapAndHoldGapMs === 'number' && measurements.tapAndHoldGapMs > 0
      ? measurements.tapAndHoldGapMs + 45
      : 0;

  const hasTermSample = fromTap > 0 || fromDoubleTap > 0 || fromTapHold > 0;
  const tappingTermMs = hasTermSample
    ? Math.min(MAX_TAPPING_TERM_MS, Math.max(MIN_TAPPING_TERM_MS, roundToNearest5(Math.max(fromTap, fromDoubleTap, fromTapHold))))
    : 200;

  const minHoldMs = Math.max(220, tappingTermMs + 80);
  const measuredHold =
    typeof measurements.holdDurationMs === 'number' && measurements.holdDurationMs > 0
      ? measurements.holdDurationMs - 40
      : 0;
  const rawHoldMs = measuredHold > 0 ? Math.max(minHoldMs, roundToNearest5(measuredHold)) : Math.max(280, minHoldMs);
  const holdThresholdMs = Math.min(800, Math.max(minHoldMs, rawHoldMs));

  return { tappingTermMs, holdThresholdMs };
}

/**
 * Computes a robust average from recent gesture timing samples (up to 5).
 * When 3+ samples exist, trims the single highest and lowest outliers so one
 * accidental fast/slow tap does not skew calibration.
 */
export function computeRobustGestureAverage(samples: number[]): number | null {
  const valid = samples
    .filter((ms) => Number.isFinite(ms) && ms > 0)
    .slice(-5);
  if (valid.length === 0) return null;
  if (valid.length <= 2) {
    return Math.round(valid.reduce((sum, v) => sum + v, 0) / valid.length);
  }
  const sorted = [...valid].sort((a, b) => a - b);
  const trimmed = sorted.slice(1, sorted.length - 1);
  return Math.round(trimmed.reduce((sum, v) => sum + v, 0) / trimmed.length);
}

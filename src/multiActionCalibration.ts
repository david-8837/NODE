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

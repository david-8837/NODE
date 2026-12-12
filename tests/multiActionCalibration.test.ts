import { describe, expect, it } from 'vitest';
import {
  computeRecommendedTappingTerm,
  MAX_TAPPING_TERM_MS,
  MIN_TAPPING_TERM_MS,
  TAPPING_TERM_PRESETS,
} from '../src/multiActionCalibration';

describe('Multi-Action timing calibration helper', () => {
  it('defaults to 200ms when no samples have been recorded', () => {
    expect(computeRecommendedTappingTerm([])).toEqual({
      recommendedMs: 200,
      maxTapDurationMs: null,
      maxDoubleTapGapMs: null,
    });
  });

  it('adds a safety margin above measured tap durations and double-tap gaps', () => {
    const result = computeRecommendedTappingTerm([
      { pressDurationMs: 112 },
      { pressDurationMs: 118, gapFromPreviousMs: 162 },
    ]);
    expect(result.maxTapDurationMs).toBe(118);
    expect(result.maxDoubleTapGapMs).toBe(162);
    // max(118 + 55 = 173, 162 + 45 = 207) -> rounded to nearest 5 = 205
    expect(result.recommendedMs).toBe(205);
  });

  it('clamps recommendations to [MIN_TAPPING_TERM_MS, MAX_TAPPING_TERM_MS]', () => {
    const fast = computeRecommendedTappingTerm([{ pressDurationMs: 25, gapFromPreviousMs: 40 }]);
    expect(fast.recommendedMs).toBe(MIN_TAPPING_TERM_MS);

    const slow = computeRecommendedTappingTerm([{ pressDurationMs: 390, gapFromPreviousMs: 550 }]);
    expect(slow.recommendedMs).toBe(MAX_TAPPING_TERM_MS);
  });

  it('exposes Fast, Balanced, and Relaxed presets', () => {
    expect(TAPPING_TERM_PRESETS.map((p) => p.ms)).toEqual([150, 200, 280]);
  });
});

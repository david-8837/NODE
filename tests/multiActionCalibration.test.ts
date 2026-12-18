import { describe, expect, it } from 'vitest';
import {
  computeCalibrationFromGestures,
  computeRecommendedTappingTerm,
  computeRobustGestureAverage,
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

  it('computes personalized tappingTermMs and holdThresholdMs from individual gesture measurements', () => {
    const result = computeCalibrationFromGestures({
      tapDurationMs: 110,
      doubleTapGapMs: 175,
      tapAndHoldGapMs: 190,
      holdDurationMs: 420,
    });
    // max(110+55=165, 175+45=220, 190+45=235) -> 235
    expect(result.tappingTermMs).toBe(235);
    // holdDurationMs - 40 = 380, which is >= tappingTermMs + 80 (315)
    expect(result.holdThresholdMs).toBe(380);
  });

  it('keeps holdThresholdMs safely above tappingTermMs even for short holds', () => {
    const result = computeCalibrationFromGestures({
      tapDurationMs: 180,
      doubleTapGapMs: null,
      tapAndHoldGapMs: null,
      holdDurationMs: 250,
    });
    expect(result.tappingTermMs).toBe(235);
    expect(result.holdThresholdMs).toBe(315);
  });

  it('trims high/low outliers when 3+ samples are collected for a gesture', () => {
    expect(computeRobustGestureAverage([])).toBeNull();
    expect(computeRobustGestureAverage([90, 110])).toBe(100);
    expect(computeRobustGestureAverage([55, 100, 105, 110, 280])).toBe(105);
  });
});

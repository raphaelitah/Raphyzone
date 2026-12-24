import { describe, it, expect } from 'vitest';
import {
  barTotalForEquipment,
  goalMultiplier,
  repMultiplier,
  weightFromHistory,
} from '../../supabase/functions/_shared/weightFormula.ts';

const log = (max_weight, difficulty = 'normal', reps = '19', created_date = '2026-12-24T15:55:00Z') => ({ max_weight, difficulty, reps, created_date });

describe('rep and goal scaling', () => {
  it('lightens high-rep sets more the higher they go', () => {
    expect([13, 19].map((r) => repMultiplier(r))).toEqual([0.7, 0.55]);
  });
  it('does not read a distance as a rep count', () => {
    expect(repMultiplier('400', 'distance')).toBe(0.8);
  });
  it('drops the strength boost above 12 reps only', () => {
    expect(goalMultiplier(1.05, 19)).toBe(1);
    expect(goalMultiplier(1.05, 8)).toBe(1.05);
    expect(goalMultiplier(0.9, 19)).toBe(0.9);
  });
});

describe('barTotalForEquipment', () => {
  it('converts a barbell total for hand-held kit', () => {
    expect(barTotalForEquipment(70, 'Barbell Back Squat', 'Kettlebell')).toBeCloseTo(28);
  });
  it('leaves barbell exercises and dumbbell calibrations alone', () => {
    expect(barTotalForEquipment(70, 'Barbell Back Squat', 'Barbell')).toBe(70);
    expect(barTotalForEquipment(22, 'Dumbbell Row', 'Dumbbell')).toBe(22);
  });
});

describe('weightFromHistory', () => {
  it('returns the logged weight for the same reps rated normal', () => {
    expect(weightFromHistory([log(12)], undefined, 19)).toBeCloseTo(12);
  });
  it('moves at least one step on easy, hard and failed', () => {
    expect(weightFromHistory([log(12, 'easy')], undefined, 19)).toBeCloseTo(14);
    expect(weightFromHistory([log(12, 'hard')], undefined, 19)).toBeCloseTo(10);
    expect(weightFromHistory([log(12, 'failed')], undefined, 19)).toBeCloseTo(9.6);
  });
  it('goes heavier for fewer reps', () => {
    expect(weightFromHistory([log(12)], undefined, 8)).toBeCloseTo(12 / 0.55);
  });
  it('keeps the weight for a carry', () => {
    expect(weightFromHistory([log(12, 'normal', '400')], undefined, '400', 'distance')).toBe(12);
  });
  it('ignores sets with no weight, bodyweight or skipped', () => {
    expect(weightFromHistory([log(null), log(0), { ...log(30), skipped: true }], undefined, 19)).toBeNull();
  });
  it('prefers whichever is newer, the log or the override', () => {
    const override = (updated_date) => ({ weight_kg: 20, updated_date });
    expect(weightFromHistory([log(12)], override('2026-12-24'), 19)).toBeCloseTo(20);
    expect(weightFromHistory([log(12)], override('2026-10-01'), 19)).toBeCloseTo(12);
  });
});

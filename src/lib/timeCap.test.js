import { describe, it, expect } from 'vitest';
import { plannedReps, keysToSkipAtCap, exerciseToLogAtCap } from './timeCap';

describe('plannedReps', () => {
  it('multiplies sets by reps', () => expect(plannedReps({ reps: '31', sets: 1 })).toBe(31));
  it('uses rounds/effective_sets for round blocks', () => expect(plannedReps({ reps: '5', sets: 1, rounds: 3, effective_sets: 3 })).toBe(15));
  it('sums ladders', () => expect(plannedReps({ reps: '10-9-8' })).toBe(27));
  it('is null for distances and empty', () => {
    expect(plannedReps({ reps: '800m' })).toBeNull();
    expect(plannedReps({ reps: '' })).toBeNull();
  });
});

const ex = (key, block_id) => ({ key, block_id });
describe('cap helpers', () => {
  const exercises = [ex('a', 'A'), ex('b', 'A'), ex('c', 'B'), ex('d', 'C')];
  it('skips what is not done and not being logged', () => {
    expect(keysToSkipAtCap(exercises, {}, new Set(), ['c'])).toEqual(['a', 'b', 'd']);
    expect(keysToSkipAtCap(exercises, { a: { difficulty: 'normal' } }, new Set(['A']), ['c'])).toEqual(['d']);
  });
  it('lands on the current exercise, else the first not done', () => {
    expect(exerciseToLogAtCap(exercises, 2, {}, new Set())).toBe(2);
    expect(exerciseToLogAtCap(exercises, 0, {}, new Set(['A']))).toBe(2);
    expect(exerciseToLogAtCap(exercises, 0, {}, new Set(['A', 'B', 'C']))).toBeNull();
  });
});

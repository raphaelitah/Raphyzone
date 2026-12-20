import { describe, it, expect } from 'vitest';
import { getTimedTarget } from './prescriptionLabel';

const t = (value, type = 'time', target) => getTimedTarget(
  { prescription_value: value, prescription_type: type },
  target ? [{ target_reps: target }] : [],
);

describe('getTimedTarget', () => {
  it.each([
    ['30 seconds', 30], ['1 minute', 60], ['5 min', 300], ['60s', 60],
    ['20-30 seconds', 30], ['40 on, 20 off', 40], ['1:30', 90], ['45', 45],
  ])('%s -> %i s', (value, seconds) => expect(t(value)).toEqual({ seconds, sides: 1 }));

  it('reads two sides, untyped time values, and lets the set number win', () => {
    expect(t('30 seconds each side')).toEqual({ seconds: 30, sides: 2 });
    expect(t('1 minute', null)).toEqual({ seconds: 60, sides: 1 });
    expect(t('30 seconds', 'time', 45)).toEqual({ seconds: 45, sides: 1 });
    expect(t('1 minute', 'time', 1)).toEqual({ seconds: 60, sides: 1 });
  });

  it('ignores reps, distance and calories', () => {
    expect(t('10', 'reps')).toBeNull();
    expect(t('400m', 'distance')).toBeNull();
    expect(t('15 cals', null)).toBeNull();
  });
});

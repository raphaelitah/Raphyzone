import { describe, it, expect } from 'vitest';
import { dateChunks, toDailyRows, toActivityRow } from '../../supabase/functions/_shared/garmin.ts';

describe('garmin sync mapping', () => {
  it('splits a range into 7-day chunks without gaps or overlap', () => {
    const now = Date.parse('2026-12-22T12:00:00Z');
    expect(dateChunks(10, now)).toEqual([['2026-12-16', '2026-12-22'], ['2026-12-13', '2026-12-15']]);
  });

  it('merges sources by date and ignores Garmin negative "no data" values', () => {
    const [row] = toDailyRows('u', {
      daily: [{ calendarDate: '2026-12-21', stress: { avgLevel: -1 }, heartRate: { restingValue: 52 } }],
      sleep: [{ calendarDate: '2026-12-21', sleepTimeSeconds: 27000, sleepScores: { overall: { value: 81 } } }],
      hrv: [{ calendarDate: '2026-12-21', lastNightAvg: 64, status: 'BALANCED' }],
      bodyBattery: [],
      weight: [],
    });
    expect(row).toMatchObject({ date: '2026-12-21', resting_hr: 52, avg_stress: null, sleep_score: 81, hrv_last_night: 64 });
  });

  it('keeps owner details out of stored activities', () => {
    const row = toActivityRow('u', { activityId: 1, startTimeGMT: '2026-12-21 06:00:00', ownerFullName: 'x' });
    expect(row.start_time).toBe('2026-12-21T06:00:00Z');
    expect(row.raw).not.toHaveProperty('ownerFullName');
  });
});

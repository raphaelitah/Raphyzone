import { describe, it, expect } from 'vitest';
import { matchActivities, suggestMatches, workoutFamily } from '../../supabase/functions/_shared/garminMatch.ts';

const session = (o) => ({ id: 's1', date: '2026-12-15', family: 'gym', start: null, ...o });
const activity = (o) => ({ id: 1, date: '2026-12-15', type: 'strength_training', start: '2026-12-15T15:50:00Z', durationS: 3600, ...o });

describe('garmin activity matching', () => {
  it('links on overlapping times', () => {
    const links = matchActivities([session({ start: '2026-12-15T15:49:38Z' })], [activity()]);
    expect(links).toEqual([{ sessionId: 's1', activityId: 1, reason: 'time' }]);
  });

  it('allows logging just after the watch stopped', () => {
    expect(matchActivities([session({ start: '2026-12-15T16:55:00Z' })], [activity()])).toHaveLength(1);
  });

  it('links a workout logged afterwards when it is the only pair that day', () => {
    expect(matchActivities([session()], [activity({ type: 'multi_sport' })])).toHaveLength(1);
  });

  it('leaves ambiguous days, other sports and clashing times alone', () => {
    expect(matchActivities([session()], [activity(), activity({ id: 2 })])).toEqual([]);
    expect(matchActivities([session({ family: 'run' })], [activity()])).toEqual([]);
    expect(matchActivities([session()], [activity({ type: 'cycling' })])).toEqual([]);
    expect(matchActivities([session({ start: '2026-12-15T06:00:00Z' })], [activity()])).toEqual([]);
  });

  it('uses the time to choose between two activities', () => {
    const links = matchActivities(
      [session({ start: '2026-12-15T15:55:00Z' })],
      [activity({ id: 2, start: '2026-12-15T05:00:00Z' }), activity()],
    );
    expect(links.map((l) => l.activityId)).toEqual([1]);
  });

  it('never repeats a rejected pair, but still matches another workout', () => {
    const rejected = activity({ rejected: ['s1'] });
    expect(matchActivities([session()], [rejected])).toEqual([]);
    expect(suggestMatches([session()], [rejected]).size).toBe(0);
    expect(matchActivities([session({ id: 's2' })], [rejected])).toHaveLength(1);
  });

  it('suggests what it will not link by itself', () => {
    expect(suggestMatches([session()], [activity(), activity({ id: 2 })]).size).toBe(2);
    expect(suggestMatches([session()], [activity({ type: 'cardio' })]).get(1)?.id).toBe('s1');
    expect(suggestMatches([session()], [activity({ type: 'cycling' })]).size).toBe(0);
    expect(suggestMatches([session({ family: 'run' })], [activity()]).size).toBe(0);
  });

  it('treats runs apart from gym work', () => {
    expect(workoutFamily('Run - Zone 2', null)).toBe('run');
    expect(workoutFamily('Rowing Bear Complex', null)).toBe('gym');
  });
});

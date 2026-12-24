import { describe, it, expect } from 'vitest';
import { watchHeadline } from './watchHeadline';

describe('watchHeadline', () => {
  it('gives the watch time and distance for a run', () => {
    expect(watchHeadline({ type: 'running', duration_s: 2357.8, distance_m: 7012 })).toEqual({ time: '39:18', distance: '7.01 km' });
  });
  it('leaves gym work and unlinked sessions to the app', () => {
    expect(watchHeadline({ type: 'strength_training', duration_s: 3600 })).toBeNull();
    expect(watchHeadline(undefined)).toBeNull();
  });
});

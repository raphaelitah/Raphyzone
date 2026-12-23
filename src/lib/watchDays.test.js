import { describe, expect, it } from 'vitest';
import { watchForDay } from './watchDays';

describe('watchForDay', () => {
  const rest = { slot_type: 'rest' };
  it('replaces rest only when something was recorded and nothing else was planned', () => {
    expect(watchForDay([rest], [{}]).replacesRest).toBe(true);
    expect(watchForDay([rest], undefined).replacesRest).toBe(false);
    expect(watchForDay([rest, { slot_type: 'workout' }], [{}]).replacesRest).toBe(false);
  });
});

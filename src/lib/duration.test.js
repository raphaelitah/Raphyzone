import { describe, expect, it } from 'vitest';
import { fmtDuration } from './duration';

describe('fmtDuration', () => {
  it('shows m:ss under an hour and h:mm:ss from an hour', () => {
    expect(fmtDuration(2357.8)).toBe('39:17');
    expect(fmtDuration(2358)).toBe('39:18');
    expect(fmtDuration(3725)).toBe('1:02:05');
  });
});

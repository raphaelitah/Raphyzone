// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { publishWindow } from './publishWindow.mjs';

const at = (iso) => publishWindow(new Date(iso));

describe('publish window', () => {
  it('opens a new day at 16:00 UTC', () => {
    expect(at('2026-12-21T15:59:00Z').dueDate).toBe('2026-12-20');
    expect(at('2026-12-21T16:00:00Z')).toEqual({ dueDate: '2026-12-21', start: '2026-12-21T16:00:00.000Z' });
  });
  it('counts a run after midnight as the previous day', () => {
    expect(at('2026-12-22T01:30:00Z')).toEqual({ dueDate: '2026-12-21', start: '2026-12-21T16:00:00.000Z' });
  });
});

import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/supabaseClient', () => ({ supabase: {} }));
const { needsSync } = await import('./garminAutoSync');

const now = Date.parse('2026-12-24T12:00:00Z');
const at = (min) => new Date(now - min * 60000).toISOString();
const check = (o) => needsSync({ connection: { status: 'connected', last_synced_at: at(5) }, savedAt: at(60), now, attemptedAt: 0, ...o });

describe('needsSync', () => {
  it('leaves fresh data alone', () => expect(check({})).toBe(false));
  it('syncs old data', () => expect(check({ connection: { status: 'connected', last_synced_at: at(16) } })).toBe(true));
  it('syncs after a workout was saved', () => expect(check({ savedAt: at(2) })).toBe(true));
  it('waits between attempts, also when the connection is failing', () => {
    const failing = { status: 'error', last_synced_at: at(600) };
    expect(check({ connection: failing, attemptedAt: now - 30000 })).toBe(false);
    expect(check({ connection: failing, attemptedAt: now - 300000 })).toBe(false);
  });
  it('does nothing without a usable key', () => {
    expect(check({ connection: null })).toBe(false);
    expect(check({ connection: { status: 'needs_key' } })).toBe(false);
  });
});

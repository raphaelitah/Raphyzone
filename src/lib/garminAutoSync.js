import { queryClientInstance } from '@/lib/query-client';
import { supabase } from '@/lib/supabaseClient';

const STALE_MS = 15 * 60 * 1000;
const MIN_GAP_MS = 60 * 1000;
let lastAttempt = 0;

export async function callGarmin(body) {
  const { data, error } = await supabase.functions.invoke('garminSync', { body });
  if (error) {
    const detail = await error.context?.json?.().catch(() => null);
    throw new Error(detail?.error || error.message);
  }
  return data;
}

// Sync when the data is old, or right after a workout was saved. A failing
// connection is retried no more often than old data is.
export function needsSync({ connection, savedAt, now, attemptedAt }) {
  if (!connection || connection.status === 'needs_key' || now - attemptedAt < MIN_GAP_MS) return false;
  const synced = connection.last_synced_at ? Date.parse(connection.last_synced_at) : 0;
  if (savedAt && Date.parse(savedAt) > Math.max(synced, attemptedAt)) return true;
  return now - Math.max(synced, attemptedAt) > STALE_MS;
}

// Quietly, in the background: the Profile page shows any connection problem.
// Admins only while the Garmin sync is being tried out.
export async function checkGarminSync(user) {
  if (user?.role !== 'admin') return;
  try {
    const [conn, saved] = await Promise.all([
      supabase.from('garmin_connections').select('status, last_synced_at').eq('user_id', user.id).maybeSingle(),
      supabase.from('workout_sessions').select('updated_date').eq('user_id', user.id).eq('status', 'completed')
        .order('updated_date', { ascending: false }).limit(1).maybeSingle(),
    ]);
    if (!needsSync({ connection: conn.data, savedAt: saved.data?.updated_date, now: Date.now(), attemptedAt: lastAttempt })) return;
    lastAttempt = Date.now();
    await callGarmin({ action: 'sync' });
    await Promise.all(['garmin', 'garminWeek', 'garminSession'].map((key) => queryClientInstance.invalidateQueries({ queryKey: [key] })));
  } catch { /* best effort */ }
}

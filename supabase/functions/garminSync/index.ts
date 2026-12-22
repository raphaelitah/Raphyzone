import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { getUserFromRequest } from '../_shared/auth.ts';
import { getServiceClient } from '../_shared/supabaseAdmin.ts';
import { corsHeaders } from '../_shared/cors.ts';
import { findLinks } from '../_shared/garminLink.ts';
import { fetchGarminData, getGarminToken, GarminKeyError } from '../_shared/garmin.ts';

declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void };

const BACKFILL_DAYS = 90;
const REFRESH_DAYS = 7;

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: corsHeaders });

async function syncUser(supabase: ReturnType<typeof getServiceClient>, userId: string, lastSyncedAt: string | null) {
  try {
    const { data: key, error: keyError } = await supabase.rpc('garmin_get_key', { p_user: userId });
    if (keyError) throw new Error(keyError.message);
    if (!key) throw new GarminKeyError('No API key stored.');
    // Cover any gap since the last successful run, plus late-arriving data.
    const gap = lastSyncedAt ? Math.ceil((Date.now() - Date.parse(lastSyncedAt)) / 864e5) : BACKFILL_DAYS;
    const days = Math.min(BACKFILL_DAYS, Math.max(REFRESH_DAYS, gap + 1));
    const { daily, activities } = await fetchGarminData(await getGarminToken(key), userId, days);

    for (const [table, rows, conflict] of [
      ['garmin_daily', daily, 'user_id,date'],
      ['garmin_activities', activities, 'user_id,activity_id'],
    ] as const) {
      if (!rows.length) continue;
      // deno-lint-ignore no-explicit-any
      const { error } = await supabase.from(table).upsert(rows as any[], { onConflict: conflict });
      if (error) throw new Error(error.message);
    }

    const { links } = await findLinks(supabase, userId);
    for (const l of links) {
      const { error } = await supabase.from('garmin_activities')
        .update({ session_id: l.sessionId, link_status: 'auto' })
        .eq('user_id', userId).eq('activity_id', l.activityId);
      if (error) throw new Error(error.message);
    }

    await supabase.from('garmin_connections')
      .update({ status: 'connected', last_error: null, last_synced_at: new Date().toISOString() })
      .eq('user_id', userId);
    return { ok: true, days: daily.length, activities: activities.length, linked: links.length };
  } catch (error) {
    const message = (error as Error).message;
    await supabase.from('garmin_connections')
      .update({ status: error instanceof GarminKeyError ? 'needs_key' : 'error', last_error: message })
      .eq('user_id', userId);
    return { ok: false, error: message };
  }
}

// Signed-in admins: `{ action: 'connect', api_key }`, `{ action: 'sync' }` or
// `{ action: 'disconnect' }`. The pg_cron job 'garmin-sync' sends the shared
// webhook secret instead and syncs every connection. Deploy with --no-verify-jwt.
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const supabase = getServiceClient();

    const secret = Deno.env.get('NOTIFY_WEBHOOK_SECRET');
    if (secret && req.headers.get('x-notify-secret') === secret) {
      const { data, error } = await supabase.from('garmin_connections').select('user_id, last_synced_at').neq('status', 'needs_key');
      if (error) throw new Error(error.message);
      EdgeRuntime.waitUntil((async () => {
        for (const c of data) await syncUser(supabase, c.user_id, c.last_synced_at);
      })());
      return json({ ok: true, queued: data.length }, 202);
    }

    const user = await getUserFromRequest(req);
    if (!user) return json({ error: 'Unauthorized' }, 401);
    const { data: caller } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
    if (caller?.role !== 'admin') return json({ error: 'Forbidden' }, 403);

    const { action, api_key } = await req.json();

    if (action === 'disconnect') {
      const { error } = await supabase.from('garmin_connections').delete().eq('user_id', user.id);
      if (error) throw new Error(error.message);
      return json({ ok: true });
    }

    if (action === 'connect') {
      const key = String(api_key || '').trim();
      if (!key || key.length > 500 || /\s/.test(key)) return json({ error: 'Paste your Garmin API key.' }, 400);
      try {
        await getGarminToken(key); // only store a key Garmin accepts
      } catch (error) {
        return json({ error: (error as Error).message }, error instanceof GarminKeyError ? 400 : 502);
      }
      const { error: rowError } = await supabase.from('garmin_connections')
        .upsert({ user_id: user.id, status: 'connected', last_error: null, last_synced_at: null }, { onConflict: 'user_id' });
      if (rowError) throw new Error(rowError.message);
      const { error: keyError } = await supabase.rpc('garmin_save_key', { p_user: user.id, p_key: key });
      if (keyError) throw new Error(keyError.message);
    } else if (action !== 'sync') {
      return json({ error: 'Unknown action' }, 400);
    }

    const { data: conn } = await supabase.from('garmin_connections').select('last_synced_at').eq('user_id', user.id).maybeSingle();
    if (!conn) return json({ error: 'Garmin is not connected.' }, 400);
    const result = await syncUser(supabase, user.id, conn.last_synced_at);
    return json(result, result.ok ? 200 : 502);
  } catch (error) {
    return json({ error: (error as Error).message }, 500);
  }
});

// Records how published posts performed (Instagram insights) in social_weekly_metrics:
// one row per post per week, so the writer can learn from views and watch time.
import { mondayOf } from './env.mjs';
import { getToken, get } from './instagram.mjs';

const LOOKBACK_DAYS = 56;

export async function collectMetrics(supabase) {
  const since = new Date(Date.now() - LOOKBACK_DAYS * 86400000).toISOString();
  const { data: posts, error } = await supabase.from('social_posts').select('id, kind, ig_media_id')
    .not('ig_media_id', 'is', null).gte('published_at', since);
  if (error) throw error;
  if (!posts.length) return { saved: 0, failed: 0 };
  const token = await getToken(supabase);
  const week = mondayOf(new Date());
  const rows = [];
  let failed = 0;
  let lastError = null;
  for (const p of posts) {
    const reel = p.kind.startsWith('reel');
    const metric = `views,reach,likes,comments,saved,shares${reel ? ',ig_reels_avg_watch_time' : ',profile_visits,follows'}`;
    try {
      const { data } = await get(`/${p.ig_media_id}/insights`, token, { metric });
      const v = Object.fromEntries(data.map((d) => [d.name, d.values?.[0]?.value ?? null]));
      rows.push({ post_id: p.id, week_start: week, views: v.views, reach: v.reach, likes: v.likes, comments: v.comments, saves: v.saved, shares: v.shares, profile_visits: v.profile_visits ?? null, raw: v });
    } catch (e) { failed++; lastError = e.message; }
  }
  if (rows.length) {
    const { error: upErr } = await supabase.from('social_weekly_metrics').upsert(rows, { onConflict: 'post_id,week_start' });
    if (upErr) throw upErr;
  }
  return { saved: rows.length, failed, lastError };
}

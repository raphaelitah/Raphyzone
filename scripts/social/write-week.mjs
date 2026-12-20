#!/usr/bin/env node
// Friday writer: drafts next week's 4 Instagram posts into social_posts, one per
// format: a workout on screen, an app screen recording, a training tip, a short story.
//
//   node scripts/social/write-week.mjs                 # next Monday's week
//   WEEK_START=2026-10-12 node scripts/social/write-week.mjs
//   FORCE=1 ...   regenerate every non-published post of the week
//   DRY_RUN=1 ... print instead of writing
//   WEEK_START=2026-10-12,2026-10-19  several weeks; each one avoids repeating the ones before
//   ONLY_SLOTS=1,5  SOCIAL_SEED=x   limit slots / repeatable picks
//
// Workout content comes from the real catalog; the model only writes the words around
// it. Reels run 7-15 seconds (end card included). The goal is audience: each format
// closes (appended in code) by asking for a save, a share or a follow, and the brand is
// carried by the end card, not by a pitch sentence.
// Posts with status 'redo' are rewritten using the reviewer's note.
import { getServiceClient, mondayOf, addDays } from './lib/env.mjs';
import { generateJson } from './lib/llm.mjs';
import { pickAngle, pickTopic } from './lib/angles.mjs';
import { PLAN, planFor, isTravelWeek } from './lib/rotation.mjs';
import { assertFresh, edges } from './lib/repetition.mjs';
import { collectMetrics } from './lib/metrics.mjs';
import { validatePost } from './lib/validate.mjs';
import { loadCatalog, pickWorkout, summarizeWorkout, featurable } from './lib/workouts.mjs';

const VOICE = `You write Instagram content for Raphyzone (@raphyzone), a workout app for people who train without a coach and are tired of deciding what to do. Tone: direct, dry-funny, warm. Faceless brand: nobody is on camera.
The account is small and the goal of every post is to grow its audience: it has to be worth something to a stranger who has never heard of the app.
Hard rules:
- Speak to the viewer as "you". Never "I", "me", "my".
- No sales pitch and no slogans: the end card already carries the brand. Never write "removes the mental load", "stop deciding", "start training" or "you didn't have to think".
- Use only the FACTS you are given. Never invent workouts, exercises, numbers, results or app features.
- No medical claims, no "shred" or "burn fat fast" language, no corporate words (seamless, effortless, unlock, elevate, journey, game-changer). At most 2 emojis per caption.
- Do not name the kind of gym (no garage, basement, home or hotel gym) unless the brief is about travel.
- Do not write a call to action (no save, share, follow or link asks): one is appended automatically.
Reply with a single JSON object only.`;

const COMMON = `"caption": string (max 400 chars, 1-3 short lines, no hashtags, no call to action), "hashtags": string[] (8-12, no # sign, lowercase)`;

// The one thing each format asks of the viewer.
const CLOSERS = {
  workout: 'Save it for your next session, and follow for more workouts like this.',
  app: 'Follow for more workouts you do not have to plan.',
  tip: 'Save this for your next session. Follow for one training tip a week.',
  story: 'Send this to the friend who does exactly this.',
};

const WORKOUT_SECONDS = 9;
const APP_SECONDS = 10;

const growth = (r) => (r.saves ?? 0) + (r.shares ?? 0) + (r.raw?.follows ?? 0);

async function performanceContext(supabase) {
  const { data } = await supabase.from('social_weekly_metrics')
    .select('post_id, views, saves, shares, raw, social_posts(kind, hook, script)')
    .order('week_start', { ascending: false }).limit(120);
  const latest = new Map();
  for (const r of data || []) if (r.social_posts && !latest.has(r.post_id)) latest.set(r.post_id, r);
  const rows = [...latest.values()].sort((a, b) => growth(b) - growth(a) || (b.views ?? 0) - (a.views ?? 0));
  if (rows.length < 6) return 'No performance data yet.';
  const line = (r) => {
    const watch = r.raw?.ig_reels_avg_watch_time;
    return `- [${r.social_posts.script?.format || r.social_posts.kind}] "${r.social_posts.hook}": ${r.views ?? '?'} views${watch ? `, watched ${(watch / 1000).toFixed(1)}s on average` : ''}, ${r.saves ?? 0} saves, ${r.shares ?? 0} shares${r.raw?.follows ? `, ${r.raw.follows} new followers` : ''}`;
  };
  return `HOW RECENT POSTS DID (learn what gets saved, shared, followed and watched; never copy wording):\nStrongest:\n${rows.slice(0, 3).map(line).join('\n')}\nWeakest:\n${rows.slice(-3).map(line).join('\n')}`;
}

function pickFresh(catalog, recentIds, used, accept = () => true) {
  const pool = catalog.filter((w) => featurable(w) && w.minutes <= 45 && w.blocks[0].steps.filter((s) => s.step_type !== 'rest').length <= 9
    && !recentIds.has(w.workout_id) && !used.has(w.workout_id) && accept(w));
  const w = pickWorkout(pool, recentIds);
  if (!w) throw new Error('No workout left that was not used in the last 8 weeks');
  return summarizeWorkout(w);
}

// Returns { kind, prompt, workoutId, script, assemble(out) }.
function brief(plan, { catalog, recentIds, used, recentAngles, recentTopics, weekStart }) {
  if (plan.format === 'workout') {
    const facts = pickFresh(catalog, recentIds, used);
    return {
      kind: 'reel_workout', facts,
      prompt: `A ${WORKOUT_SECONDS}-second reel that is just one real workout, listed in full on screen from the first frame. People should want to save it. You write the headline above the list ("hook") and a short caption. The headline says who or what moment the workout is for, or why it is worth saving. Do not repeat the workout name, list or equipment in the headline.\nFACTS:\n${JSON.stringify(facts)}\nThe only duration you may mention is ${Math.round(facts.minutes)} minutes.\nJSON shape: { "hook": string (max 45 chars), ${COMMON} }`,
      assemble: (out) => ({ scenes: [{ seconds: WORKOUT_SECONDS, visual: 'workout', on_screen_text: out.hook }], workout: facts }),
    };
  }
  if (plan.format === 'app') {
    const facts = pickFresh(catalog, recentIds, used);
    return {
      kind: 'reel_workout', facts,
      prompt: `A ${APP_SECONDS}-second screen recording of the Raphyzone app: the workout library, the name "${facts.name}" being typed into the search box, the workout opening, and its exercises scrolling past. You write the headline shown above the recording ("hook") and a short caption. Claim nothing about the app beyond what the recording shows.\nFACTS:\n${JSON.stringify(facts)}\nThe only duration you may mention is ${Math.round(facts.minutes)} minutes.\nJSON shape: { "hook": string (max 40 chars), ${COMMON} }`,
      assemble: (out) => ({ scenes: [{ seconds: APP_SECONDS, visual: 'app', on_screen_text: out.hook }], workout: facts }),
    };
  }
  if (plan.format === 'tip') {
    const topic = pickTopic(recentTopics);
    recentTopics.unshift(topic.id);
    return {
      kind: 'carousel_smarter', topic,
      prompt: `A carousel that teaches ONE useful training tip, worth saving even by someone who will never use an app. Topic: ${topic.title}. Slide 1 is the cover: a specific promise or question. Each following slide carries one clear point; the last one says what to do at your next session. Do not mention Raphyzone or any app.\nFACTS (everything you may state; use no number that is not in here):\n${topic.facts}\nJSON shape: { "hook": string (max 60 chars), "slides": [ { "title": string (max 8 words), "body": string (max 25 words, may be empty) } ] (4-6 slides, slide 1 title repeats the hook), ${COMMON} }`,
      assemble: () => ({ topic_id: topic.id }),
    };
  }
  const travel = isTravelWeek(weekStart);
  const angle = pickAngle(travel, recentAngles);
  recentAngles.unshift(angle.id);
  return {
    kind: travel ? 'reel_travel' : 'reel_workout', angle, travel,
    prompt: `A very short story reel: 3 or 4 lines of on-screen text over stock footage, about 12 seconds in all. Situation: ${angle.text}${travel ? ' It happens while travelling; say so however feels natural.' : ''} The first line must stop the scroll on its own. Each line follows from the one before and the last one lands a joke or a small truth. Do not mention Raphyzone, any app or any specific workout.\nJSON shape: { "hook": string (max 60 chars, same as the first line), "scenes": [ { "seconds": 3 or 4, "on_screen_text": string (max 9 words), "footage_query": string (2-4 words naming a literal indoor object or action a stock site would have, such as "bare feet carpet" or "hotel bed lamp"; no figurative words; all different) } ] (3-4 scenes, at most 13 seconds in total), "music_mood": "calm"|"driving"|"upbeat", ${COMMON} }`,
    assemble: (out) => ({ scenes: out.scenes.map((s) => ({ ...s, visual: 'plain' })), angle_id: angle.id, music_mood: out.music_mood }),
  };
}

function finalize(out, format) {
  let body = out.caption.trim();
  const kept = body.split(/(?<=[.!?])\s+/).filter((x) => !/\b(try it for free|try raphyzone|link in bio|follow (for|us|me)|save this for|send this to)\b/i.test(x));
  if (kept.length) body = kept.join(' ');
  const tags = out.hashtags.map((h) => String(h).replace(/^#/, '').toLowerCase().replace(/[^a-z0-9_]/g, '')).filter(Boolean).slice(0, 15);
  return { caption: `${body}\n\n${CLOSERS[format]}`, hashtags: [...new Set(tags)] };
}

// A/B helper: SOCIAL_SEED makes picks repeatable between runs.
function seedRandom(seed) {
  let a = [...String(seed)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// drafted: posts from earlier weeks of this run, which a dry run has not saved anywhere.
async function writeWeek(supabase, weekStart, drafted) {
  if (new Date(`${weekStart}T00:00:00Z`).getUTCDay() !== 1) throw new Error(`WEEK_START ${weekStart} is not a Monday`);
  const dry = !!process.env.DRY_RUN;

  const { data: existing, error: exErr } = await supabase.from('social_posts').select('*').eq('week_start', weekStart);
  if (exErr) throw exErr;
  const bySlot = new Map((existing || []).map((p) => [p.slot, p]));
  const only = process.env.ONLY_SLOTS ? new Set(process.env.ONLY_SLOTS.split(',').map(Number)) : null;
  const slots = new Set([...PLAN.map((p) => p.slot), ...(existing || []).filter((p) => p.status === 'redo').map((p) => p.slot)]);
  const todo = [...slots].sort((a, b) => a - b).map(planFor).filter((p) => !only || only.has(p.slot)).filter((p) => {
    const cur = bySlot.get(p.slot);
    if (!cur) return true;
    if (cur.status === 'published') return false;
    return cur.status === 'redo' || !!process.env.FORCE;
  });
  if (!todo.length) { console.log(`Week ${weekStart}: nothing to write.`); return; }

  if (!dry) {
    try {
      const m = await collectMetrics(supabase);
      console.log(`Metrics: ${m.saved} posts recorded${m.failed ? `, ${m.failed} failed (${m.lastError})` : ''}.`);
    } catch (e) { console.error(`Metrics not collected: ${e.message}`); }
  }

  const [catalog, perf, recentRes] = await Promise.all([
    loadCatalog(supabase),
    performanceContext(supabase),
    supabase.from('social_posts').select('source_workout_ids, hook, script, slides, week_start, slot')
      .gte('week_start', addDays(weekStart, -56)).order('week_start', { ascending: false }).order('slot', { ascending: false }),
  ]);
  if (recentRes.error) throw recentRes.error;
  const rewriting = (r) => r.week_start === weekStart && todo.some((t) => t.slot === r.slot);
  const stored = new Set(recentRes.data.map((r) => `${r.week_start}/${r.slot}`));
  const recent = [...drafted.filter((r) => !stored.has(`${r.week_start}/${r.slot}`)), ...recentRes.data.filter((r) => !rewriting(r))];
  const recentIds = new Set(recent.flatMap((r) => r.source_workout_ids));
  const replaced = recentRes.data.filter(rewriting); // their angle / topic counts as just used
  const recentAngles = [...replaced, ...recent].map((r) => r.script?.angle_id).filter(Boolean);
  const recentTopics = [...replaced, ...recent].map((r) => r.script?.topic_id).filter(Boolean);
  const used = new Set();

  const logCall = (row) => { if (!dry) supabase.from('llm_call_logs').insert(row).then(({ error }) => error && console.error('llm_call_logs insert failed:', error.message)); };
  const failures = [];
  for (const plan of todo) {
    try {
      const cur = bySlot.get(plan.slot);
      const b = brief(plan, { catalog, recentIds, used, recentAngles, recentTopics, weekStart });
      const seen = recent.map(edges);
      const taken = [...new Set(seen.flatMap((e) => e.openings))].slice(0, 60);
      const endings = [...new Set(seen.map((e) => e.ending).filter(Boolean))].slice(0, 30);
      let user = `${b.prompt}\n\n${perf}\n\nAlready used in the last 8 weeks. Do not start a hook or first line with: ${taken.join(' / ') || 'nothing yet'}. Do not end on: ${endings.join(' / ') || 'nothing yet'}.`;
      if (cur?.redo_note) user += `\nThe reviewer rejected the previous version ("${cur.hook}"). Their note: ${cur.redo_note}. Write a clearly different take.`;
      const validate = (o) => {
        validatePost(plan.format, o, { minutes: b.facts?.minutes, topic: b.topic });
        assertFresh(o, recent);
        return o;
      };
      let out;
      for (let attempt = 1; !out; attempt++) {
        try {
          out = await generateJson({ system: VOICE, user, validate, log: logCall });
        } catch (e) {
          if (attempt === 2) throw e;
          user += `\nPrevious answers were rejected: ${e.message.slice(0, 500)}`;
        }
      }
      const isReel = b.kind.startsWith('reel');
      const { caption, hashtags } = finalize(out, plan.format);
      const row = {
        week_start: weekStart,
        slot: plan.slot,
        kind: b.kind,
        status: 'draft',
        hook: out.hook.slice(0, 120),
        caption,
        hashtags,
        slides: isReel ? [] : out.slides,
        script: { v: 2, format: plan.format, ...b.assemble(out) },
        source_workout_ids: b.facts ? [b.facts.workout_id] : [],
        asset_urls: [],
        render_status: 'pending',
        render_error: null,
        redo_note: null,
        publish_error: null,
        scheduled_date: addDays(weekStart, plan.day),
        updated_date: new Date().toISOString(),
      };
      if (b.facts) used.add(b.facts.workout_id);
      recent.unshift(row);
      drafted.unshift(row);
      if (dry) { console.log(JSON.stringify(row, null, 2)); continue; }
      const { error } = await supabase.from('social_posts').upsert(row, { onConflict: 'week_start,slot' });
      if (error) throw error;
      console.log(`Slot ${plan.slot} (${plan.format}): "${row.hook}"`);
    } catch (err) {
      failures.push(plan.slot);
      console.error(`Slot ${plan.slot} (${plan.format}) failed: ${err.message}`);
    }
  }
  if (failures.length) throw new Error(`Slots failed: ${failures.join(', ')} (rerun to retry just those)`);
}

async function main() {
  if (process.env.SOCIAL_SEED) seedRandom(process.env.SOCIAL_SEED);
  const supabase = getServiceClient();
  const weeks = (process.env.WEEK_START || mondayOf(new Date(Date.now() + 3 * 86400000))).split(','); // Friday run -> next Monday
  const drafted = [];
  for (const week of weeks) await writeWeek(supabase, week.trim(), drafted);
}

main().catch((err) => { console.error(err); process.exit(1); });

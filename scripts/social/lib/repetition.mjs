// A new draft may not reuse an opening or an ending from the last 8 weeks.
// (Workouts are excluded from the candidate pool before the model is called.)

// Stock lines that made every post sound the same; never allowed again.
const BANNED = [
  [/removes? the mental load/i, 'the old pitch sentence'],
  [/(didn'?t|did not|never) (have|had)? ?to think( once)?|didn'?t think once/i, 'the "didn\'t have to think" ending'],
  [/stop deciding|start training/i, 'the end-card slogan'],
];

const words = (t) => String(t || '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);

export const openingKey = (t) => words(t).slice(0, 3).join(' ');
export const endingKey = (t) => words(t).slice(-4).join(' ');

// The first and last thing a viewer reads. `post` is a social_posts row or model output.
export function edges(post) {
  const scenes = (post.script?.scenes || post.scenes || []).map((s) => s.on_screen_text).filter(Boolean);
  const slides = (post.slides || []).map((s) => s.title || s.body).filter(Boolean);
  const lines = scenes.length ? scenes : slides;
  return { openings: [post.hook, lines[0]].filter(Boolean).map(openingKey), ending: lines.length > 1 ? endingKey(lines.at(-1)) : '' };
}

export function assertFresh(out, recentPosts) {
  const all = [out.hook, out.caption, ...(out.scenes || []).map((s) => s.on_screen_text), ...(out.slides || []).flatMap((s) => [s.title, s.body])].join(' \n ');
  for (const [re, what] of BANNED) if (re.test(all)) throw new Error(`reuses ${what}`);
  const mine = edges(out);
  const seen = recentPosts.map(edges);
  const openings = new Set(seen.flatMap((e) => e.openings));
  const clash = mine.openings.find((o) => openings.has(o));
  if (clash) throw new Error(`opening "${clash}..." was used in the last 8 weeks; start differently`);
  if (mine.ending && seen.some((e) => e.ending === mine.ending)) throw new Error(`ending "...${mine.ending}" was used in the last 8 weeks; end differently`);
}

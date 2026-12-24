// Links Garmin watch activities to completed workouts. A link is automatic only
// when it is unambiguous; everything else is left for the user to link by hand.
export type MatchSession = { id: string; date: string; family: Family; start: string | null; name?: string | null };
export type MatchActivity = { id: number; date: string; type: string | null; start: string | null; durationS: number | null; rejected?: string[] };
export type Family = 'run' | 'gym' | 'other';

const RUN_TYPES = ['running', 'treadmill_running', 'track_running', 'trail_running', 'walking'];
const GYM_TYPES = ['strength_training', 'indoor_cardio', 'multi_sport', 'hiit', 'fitness_equipment'];
const SLACK_MS = 30 * 60 * 1000;

export const activityFamily = (type: string | null): Family =>
  RUN_TYPES.includes(type ?? '') ? 'run' : GYM_TYPES.includes(type ?? '') ? 'gym' : 'other';

export const workoutFamily = (name: string | null, subModality: string | null): Family =>
  subModality === 'Running' || /\brun\b/i.test(name ?? '') ? 'run' : 'gym';

// The app's start time falls inside the watch recording, give or take 30 min:
// a workout is often logged just after the watch is stopped.
function overlaps(s: MatchSession, a: MatchActivity) {
  if (!s.start || !a.start) return false;
  const at = Date.parse(s.start);
  const from = Date.parse(a.start);
  return at >= from - SLACK_MS && at <= from + (a.durationS ?? 0) * 1000 + SLACK_MS;
}

export function matchActivities(sessions: MatchSession[], activities: MatchActivity[]) {
  const links: { sessionId: string; activityId: number; reason: 'time' | 'only one that day' }[] = [];
  const usedS = new Set<string>();
  const usedA = new Set<number>();
  const fits = (s: MatchSession, a: MatchActivity) =>
    !usedS.has(s.id) && !usedA.has(a.id) && !a.rejected?.includes(s.id) && s.date === a.date && s.family === activityFamily(a.type);
  const link = (s: MatchSession, a: MatchActivity, reason: 'time' | 'only one that day') => {
    usedS.add(s.id);
    usedA.add(a.id);
    links.push({ sessionId: s.id, activityId: a.id, reason });
  };

  // 1. Times agree, and neither side has a second candidate.
  for (const s of sessions) {
    const hits = activities.filter((a) => fits(s, a) && overlaps(s, a));
    if (hits.length === 1 && sessions.filter((o) => fits(o, hits[0]) && overlaps(o, hits[0])).length === 1) link(s, hits[0], 'time');
  }
  // 2. No app start time (logged afterwards): link only a one-to-one pair.
  for (const s of sessions) {
    if (s.start) continue;
    const hits = activities.filter((a) => fits(s, a));
    if (hits.length === 1 && sessions.filter((o) => fits(o, hits[0])).length === 1) link(s, hits[0], 'only one that day');
  }
  return links;
}

// Types that don't say what was done, so they may be any workout.
const VAGUE_TYPES = ['other', 'cardio', 'training'];

// Plausible but not certain: the user is asked. Returns at most one workout per
// recording, preferring one whose type and times agree.
export function suggestMatches(sessions: MatchSession[], activities: MatchActivity[]) {
  const suggestions = new Map<number, MatchSession>();
  for (const a of activities) {
    const score = (s: MatchSession) => (s.family === activityFamily(a.type) ? 2 : 0) + (overlaps(s, a) ? 1 : 0);
    const [best] = sessions
      .filter((s) => s.date === a.date && !a.rejected?.includes(s.id)
        && (s.family === activityFamily(a.type) || VAGUE_TYPES.includes(a.type ?? '')))
      .sort((x, y) => score(y) - score(x));
    if (best) suggestions.set(a.id, best);
  }
  return suggestions;
}

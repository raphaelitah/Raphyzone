import { matchActivities, workoutFamily } from './garminMatch.ts';

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

// Loads one user's unlinked recordings and the completed workouts they could
// belong to. Used by the sync (service role) and by the app's suggestions.
export async function loadCandidates(supabase: any, userId: string) {
  const must = ({ data, error }: any) => {
    if (error) throw new Error(error.message);
    return data ?? [];
  };
  const activities = must(await supabase.from('garmin_activities')
    .select('activity_id, type, start_time, duration_s, session_id, link_status, rejected_session_ids, local_start:raw->>startTimeLocal')
    .eq('user_id', userId));
  // 'unlinked' dates from before rejections were stored per workout.
  const open = activities.filter((a: any) => !a.session_id && a.link_status !== 'unlinked' && a.local_start);
  if (!open.length) return { sessions: [], activities: [] };

  const from = open.map((a: any) => a.local_start.slice(0, 10)).sort()[0];
  const taken = new Set(activities.map((a: any) => a.session_id).filter(Boolean));
  const sessions = must(await supabase.from('workout_sessions')
    .select('id, date, workout_id, workout_name, start_timestamp')
    .eq('user_id', userId).eq('status', 'completed').gte('date', from))
    .filter((s: any) => !taken.has(s.id));

  const ids = [...new Set(sessions.map((s: any) => s.workout_id).filter(Boolean))] as string[];
  const uuids = ids.filter((id) => UUID.test(id));
  const workouts = [
    ...(ids.length ? must(await supabase.from('workouts').select('id, workout_id, sub_modality').in('workout_id', ids)) : []),
    ...(uuids.length ? must(await supabase.from('workouts').select('id, workout_id, sub_modality').in('id', uuids)) : []),
  ];
  const sub = new Map(workouts.flatMap((w: any) => [[w.id, w.sub_modality], [w.workout_id, w.sub_modality]]));

  return {
    sessions: sessions.map((s: any) => ({ id: s.id, name: s.workout_name, date: s.date, start: s.start_timestamp, family: workoutFamily(s.workout_name, sub.get(s.workout_id) ?? null) })),
    activities: open.map((a: any) => ({ id: a.activity_id, date: a.local_start.slice(0, 10), type: a.type, start: a.start_time, durationS: a.duration_s, rejected: a.rejected_session_ids ?? [] })),
  };
}

// The automatic links. Nothing is written here.
export async function findLinks(supabase: any, userId: string) {
  const { sessions, activities } = await loadCandidates(supabase, userId);
  return { links: matchActivities(sessions, activities) };
}

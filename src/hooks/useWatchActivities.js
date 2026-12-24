import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/AuthContext';
import { supabase } from '@/lib/supabaseClient';
import { loadCandidates } from '../../supabase/functions/_shared/garminLink.ts';
import { suggestMatches } from '../../supabase/functions/_shared/garminMatch.ts';

// Watch activities with no workout in the app, from a date (and before another,
// if given), grouped by the local day they were recorded, each with the workout
// it may belong to (`suggestion`). Empty for users without Garmin data.
export function useWatchActivities(fromDate, beforeDate) {
  const { user } = useAuth();
  const { data } = useQuery({
    queryKey: ['garminWeek', user?.id, fromDate, beforeDate],
    queryFn: async () => {
      let query = supabase.from('garmin_activities')
        .select('activity_id, type, duration_s, local_start:raw->>startTimeLocal')
        .eq('user_id', user.id).is('session_id', null).gte('raw->>startTimeLocal', fromDate)
        .order('start_time');
      if (beforeDate) query = query.lt('raw->>startTimeLocal', beforeDate);
      const { data: rows, error } = await query;
      if (error) throw error;
      let suggestions = new Map();
      if (rows.length) {
        const { sessions, activities } = await loadCandidates(supabase, user.id);
        suggestions = suggestMatches(sessions, activities);
      }
      const byDate = {};
      for (const a of rows) (byDate[a.local_start.slice(0, 10)] ||= []).push({ ...a, suggestion: suggestions.get(a.activity_id) });
      return byDate;
    },
    enabled: !!user,
  });
  return data || {};
}

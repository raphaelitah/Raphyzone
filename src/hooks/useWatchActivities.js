import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/AuthContext';
import { supabase } from '@/lib/supabaseClient';

// Watch activities with no workout in the app, from a date on, grouped by the
// local day they were recorded. Empty for users without Garmin data.
export function useWatchActivities(fromDate) {
  const { user } = useAuth();
  const { data } = useQuery({
    queryKey: ['garminWeek', user?.id, fromDate],
    queryFn: async () => {
      const { data: rows, error } = await supabase.from('garmin_activities')
        .select('activity_id, type, duration_s, local_start:raw->>startTimeLocal')
        .eq('user_id', user.id).is('session_id', null).gte('raw->>startTimeLocal', fromDate)
        .order('start_time');
      if (error) throw error;
      const byDate = {};
      for (const a of rows) (byDate[a.local_start.slice(0, 10)] ||= []).push(a);
      return byDate;
    },
    enabled: !!user,
  });
  return data || {};
}

import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/AuthContext';
import { supabase } from '@/lib/supabaseClient';

const FIELDS = 'activity_id, session_id, name, type, duration_s, distance_m, avg_hr, max_hr, calories, training_load, local_start:raw->>startTimeLocal';

async function loadActivities(userId, sessionId, date) {
  const { data, error } = await supabase.from('garmin_activities').select(FIELDS)
    .eq('user_id', userId).or(`session_id.eq.${sessionId},session_id.is.null`);
  if (error) throw error;
  return {
    linked: data.find((a) => a.session_id === sessionId),
    sameDay: data.filter((a) => !a.session_id && a.local_start?.slice(0, 10) === date),
  };
}

// The watch activity linked to a completed workout, plus that day's unlinked ones.
export function useGarminSession(sessionId, date) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['garminSession', user?.id, sessionId],
    queryFn: () => loadActivities(user.id, sessionId, date),
    enabled: !!user && !!sessionId,
  });
}

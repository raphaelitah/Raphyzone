import { activityFamily } from '../../supabase/functions/_shared/garminMatch.ts';
import { fmtDuration } from './duration';

// On a linked run the watch measured time and distance, while the app's distance
// is pre-filled from the prescription, so the watch leads. Display only: nothing
// saved changes. Null means the app's own figures stand.
export function watchHeadline(activity) {
  if (!activity || activityFamily(activity.type) !== 'run') return null;
  return {
    // Rounded first, so the watch's 2357.8s reads 39:18 like the app's own time.
    time: activity.duration_s > 0 ? fmtDuration(Math.round(activity.duration_s)) : null,
    distance: activity.distance_m > 0 ? `${(activity.distance_m / 1000).toFixed(2)} km` : null,
  };
}

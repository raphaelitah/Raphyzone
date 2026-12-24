import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Watch } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/use-toast';
import { useAuth } from '@/lib/AuthContext';
import { fmtDuration } from '@/lib/duration';
import { useGarminSession } from '@/hooks/useGarminSession';
import { watchHeadline } from '@/lib/watchHeadline';
import { supabase } from '@/lib/supabaseClient';

// Rounded first, so the watch's 2357.8s reads 39:18 like the app's own time.
const clock = (s) => fmtDuration(Math.round(s || 0));

// What the watch recorded for a completed workout. Renders nothing for users
// without Garmin data.
export default function GarminSessionCard({ sessionId, date }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const { data } = useGarminSession(sessionId, date);

  if (!data || (!data.linked && !data.sameDay.length)) return null;
  const { linked, sameDay } = data;

  const link = async (activityId, session) => {
    setBusy(true);
    const { error } = await supabase.rpc('garmin_link_activity', { p_activity: activityId, p_session: session });
    if (error) toast({ title: 'Garmin', description: error.message, variant: 'destructive' });
    queryClient.invalidateQueries({ queryKey: ['garminWeek', user.id] });
    await queryClient.invalidateQueries({ queryKey: ['garminSession', user.id] });
    setBusy(false);
  };

  // On runs, time and distance are the sheet's headline, so they aren't repeated here.
  const headlined = watchHeadline(linked);
  const stats = linked && [
    ['Time', headlined ? null : clock(linked.duration_s)],
    ['Distance', !headlined && linked.distance_m > 0 ? `${(linked.distance_m / 1000).toFixed(2)} km` : null],
    ['Avg HR', linked.avg_hr],
    ['Max HR', linked.max_hr],
    ['Calories', linked.calories],
    ['Load', linked.training_load != null ? Math.round(linked.training_load) : null],
  ].filter(([, v]) => v != null);

  return (
    <Card className="rounded-2xl border-border p-4 space-y-2" data-testid="garmin-session">
      <p className="text-sm font-medium flex items-center gap-1.5">
        <Watch className="h-4 w-4 text-muted-foreground" /> {linked ? 'From your watch' : 'On your watch that day'}
      </p>
      {linked ? (
        <>
          <div className="grid grid-cols-3 gap-2">
            {stats.map(([label, value]) => (
              <div key={label}>
                <p className="text-[11px] text-muted-foreground">{label}</p>
                <p className="text-sm font-semibold">{value}</p>
              </div>
            ))}
          </div>
          <button type="button" disabled={busy} onClick={() => link(linked.activity_id, null)} className="text-xs text-muted-foreground underline underline-offset-2">
            Not this workout? Unlink
          </button>
        </>
      ) : (
        sameDay.map((a) => (
          <div key={a.activity_id} className="flex items-center justify-between gap-2">
            <span className="text-sm text-muted-foreground">{a.local_start.slice(11, 16)} · {a.name} · {clock(a.duration_s)}</span>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => link(a.activity_id, sessionId)} className="rounded-lg shrink-0">Link</Button>
          </div>
        ))
      )}
    </Card>
  );
}

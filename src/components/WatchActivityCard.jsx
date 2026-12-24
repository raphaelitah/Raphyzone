import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Clock, Watch } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/supabaseClient';
import { Card } from '@/components/ui/card';
import { fmtDuration } from '@/lib/duration';

const label = (type) => (type ? type.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()) : 'Watch activity');

// "Is this your <workout>?" for a recording that wasn't linked by itself.
function MatchSuggestion({ activityId, session }) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const answer = async (rpc) => {
    setBusy(true);
    const { error } = await supabase.rpc(rpc, { p_activity: activityId, p_session: session.id });
    if (error) toast({ title: 'Garmin', description: error.message, variant: 'destructive' });
    await Promise.all(['garminWeek', 'garminSession'].map((key) => queryClient.invalidateQueries({ queryKey: [key] })));
    setBusy(false);
  };
  return (
    <div className="flex items-center justify-between gap-2 mt-3" data-testid="watch-suggestion">
      <p className="text-sm min-w-0">Is this your <span className="font-medium">{session.name || 'workout'}</span>?</p>
      <div className="flex gap-2 shrink-0">
        <Button size="sm" disabled={busy} onClick={() => answer('garmin_link_activity')} className="rounded-lg bg-brand text-brand-foreground hover:bg-brand/90">Link</Button>
        <Button size="sm" variant="ghost" disabled={busy} onClick={() => answer('garmin_reject_match')} className="rounded-lg">No</Button>
      </div>
    </div>
  );
}

// Something the watch recorded that isn't linked to a workout: type and length only.
export default function WatchActivityCard({ activity, actions = null }) {
  return (
    <Card className="rounded-2xl border border-brand/30 bg-brand/5 p-4" data-testid="watch-activity">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Watch className="h-4 w-4 text-brand shrink-0" />
          <p className="font-medium truncate">{label(activity.type)}</p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span className="flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
            <Clock className="h-3.5 w-3.5" />{fmtDuration(Math.round(activity.duration_s || 0))}
          </span>
          {actions}
        </div>
      </div>
      {activity.suggestion && <MatchSuggestion activityId={activity.activity_id} session={activity.suggestion} />}
    </Card>
  );
}

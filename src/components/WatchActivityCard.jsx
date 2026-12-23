import { Clock, Watch } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { fmtDuration } from '@/lib/duration';

const label = (type) => (type ? type.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()) : 'Watch activity');

// Something the watch recorded that isn't a workout in the app: type and length only.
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
    </Card>
  );
}

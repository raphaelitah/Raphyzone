import { CheckCircle2, ChevronRight, Clock, Dumbbell, Moon, Route, Sparkles } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { workoutMinutes } from '@/lib/workoutStructure';
import { cn } from '@/lib/utils';

// One planned day entry (rest, activity or workout), shared by This week and
// Past weeks. `controls` holds what differs: action buttons or a date label.
export default function PlanSlotCard({ slot, workout = null, exerciseCount = 0, done = false, isToday = false, isPast = false, controls = null, onOpen = undefined, onSuggestions = undefined }) {
  if (slot.slot_type === 'rest') {
    return (
      <Card className={cn('rounded-2xl border p-4', isPast ? 'border-brand/30 bg-brand/5' : 'bg-muted/30', !isPast && (isToday ? 'border-border' : 'border-border/60'))}>
        <div className="flex items-center justify-between gap-2">
          <div className={cn('flex items-center gap-1.5', isPast ? 'text-brand' : 'text-muted-foreground')}>
            <Moon className="h-4 w-4" />
            <p className="font-medium">Rest</p>
          </div>
          {controls}
        </div>
      </Card>
    );
  }

  if (slot.slot_type === 'activity' && !slot.workout_id) {
    const suggestions = slot.suggested_workout_ids?.length || 0;
    return (
      <Card className={cn('rounded-2xl border p-4', isToday ? 'border-amber-300 bg-amber-50/50' : 'border-amber-200/60 bg-amber-50/30')}>
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <p className="font-semibold truncate capitalize flex items-center gap-1.5">
              <Route className="h-4 w-4 text-amber-600 shrink-0" />
              {slot.activity || 'Activity'}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">Activity day</p>
          </div>
          <div className="shrink-0">{controls}</div>
        </div>
        {onSuggestions && suggestions > 0 && (
          <button onClick={onSuggestions} className="mt-3 text-xs font-medium text-amber-700 flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5" /> {suggestions} guided suggestions
          </button>
        )}
      </Card>
    );
  }

  const isGuidedActivity = slot.slot_type === 'activity';
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(); } }}
      className="w-full text-left cursor-pointer"
    >
      <Card className={cn('rounded-2xl border p-4 transition-colors', done ? 'border-brand/30 bg-brand/5' : isToday ? 'border-brand' : isGuidedActivity ? 'border-amber-200/60 bg-amber-50/30 hover:border-amber-300' : 'border-border hover:border-foreground/20')}>
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              {slot.manual && (
                <span className="inline-flex items-center text-[10px] font-medium text-emerald-700 bg-emerald-100 rounded px-1.5 py-0.5 shrink-0">Extra</span>
              )}
              {isGuidedActivity && (
                <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-amber-700 bg-amber-100 rounded px-1.5 py-0.5 capitalize shrink-0"><Route className="h-3 w-3" />{slot.activity}</span>
              )}
              <p className="font-semibold truncate">{workout?.name || slot.workout_name}</p>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{slot.modality || workout?.format_label || 'Workout'}</p>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            {controls}
            {done ? <CheckCircle2 className="h-4 w-4 text-brand shrink-0" /> : isToday ? <span className="h-2 w-2 rounded-full bg-brand shrink-0" /> : null}
          </div>
        </div>
        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center gap-4 text-xs text-muted-foreground min-w-0">
            <span className="flex items-center gap-1 shrink-0"><Clock className="h-3.5 w-3.5" />{workoutMinutes(workout) || '~45'} min</span>
            <span className="flex items-center gap-1 shrink-0"><Dumbbell className="h-3.5 w-3.5" />{exerciseCount} {exerciseCount === 1 ? 'Exercise' : 'Exercises'}</span>
            {workout?.workout_category && <span className="capitalize truncate">{workout.workout_category}</span>}
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
        </div>
      </Card>
    </div>
  );
}

-- Time-capped workouts: when the master clock hits the cap the athlete logs the exercise in
-- progress (with reps done vs planned) and everything not reached is saved as skipped, so two
-- attempts at the same workout can be compared.
alter table public.exercise_sessions
  add column if not exists reps_completed integer check (reps_completed is null or reps_completed >= 0),
  add column if not exists reps_planned integer check (reps_planned is null or reps_planned >= 0),
  add column if not exists skipped boolean not null default false;

alter table public.workout_sessions
  add column if not exists time_cap_reached boolean not null default false;

-- A watch activity can belong to one completed workout. 'unlinked' records that
-- the user removed a match, so the automatic matcher leaves the activity alone.
alter table public.garmin_activities
  add column session_id uuid references public.workout_sessions(id) on delete set null,
  add column link_status text check (link_status in ('auto', 'manual', 'unlinked'));

create unique index garmin_activities_session on public.garmin_activities (session_id) where session_id is not null;

-- The only write a signed-in user has on Garmin data: link one of their own
-- activities to one of their own workouts, or unlink it (p_session null).
create or replace function public.garmin_link_activity(p_activity bigint, p_session uuid)
returns void language plpgsql security definer set search_path to 'public', 'pg_temp'
as $$
begin
  if p_session is not null then
    if not exists (select 1 from public.workout_sessions where id = p_session and user_id = auth.uid()) then
      raise exception 'Workout not found';
    end if;
    update public.garmin_activities set session_id = null, link_status = 'unlinked'
    where session_id = p_session and user_id = auth.uid() and activity_id <> p_activity;
  end if;
  update public.garmin_activities
  set session_id = p_session, link_status = case when p_session is null then 'unlinked' else 'manual' end
  where activity_id = p_activity and user_id = auth.uid();
  if not found then raise exception 'Activity not found'; end if;
end;
$$;

revoke all on function public.garmin_link_activity(bigint, uuid) from public, anon;
grant execute on function public.garmin_link_activity(bigint, uuid) to authenticated, service_role;

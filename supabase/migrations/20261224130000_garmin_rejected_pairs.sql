-- Saying "No" to a suggested match, or unlinking one, rules out that pair only:
-- the recording can still match another workout.
alter table public.garmin_activities
  add column rejected_session_ids uuid[] not null default '{}';

create or replace function public.garmin_link_activity(p_activity bigint, p_session uuid)
returns void language plpgsql security definer set search_path to 'public', 'pg_temp'
as $$
begin
  if p_session is not null then
    if not exists (select 1 from public.workout_sessions where id = p_session and user_id = auth.uid()) then
      raise exception 'Workout not found';
    end if;
    update public.garmin_activities
    set session_id = null, link_status = null, rejected_session_ids = array_append(rejected_session_ids, p_session)
    where session_id = p_session and user_id = auth.uid() and activity_id <> p_activity;
  end if;
  update public.garmin_activities
  set session_id = p_session,
      link_status = case when p_session is null then null else 'manual' end,
      rejected_session_ids = case
        when p_session is not null then array_remove(rejected_session_ids, p_session)
        when session_id is not null then array_append(rejected_session_ids, session_id)
        else rejected_session_ids end
  where activity_id = p_activity and user_id = auth.uid();
  if not found then raise exception 'Activity not found'; end if;
end;
$$;

create function public.garmin_reject_match(p_activity bigint, p_session uuid)
returns void language plpgsql security definer set search_path to 'public', 'pg_temp'
as $$
begin
  update public.garmin_activities
  set rejected_session_ids = array_append(rejected_session_ids, p_session)
  where activity_id = p_activity and user_id = auth.uid();
  if not found then raise exception 'Activity not found'; end if;
end;
$$;

revoke all on function public.garmin_reject_match(bigint, uuid) from public, anon;
grant execute on function public.garmin_reject_match(bigint, uuid) to authenticated, service_role;

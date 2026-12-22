-- Garmin Personal API sync (first version: admins only, enforced in the
-- garminSync edge function). Each user's API key lives in Vault as
-- 'garmin_key_<user_id>' and is reachable by the service role only.
create table public.garmin_connections (
  user_id uuid primary key references auth.users(id) on delete cascade,
  status text not null default 'connected' check (status in ('connected', 'needs_key', 'error')),
  last_synced_at timestamptz,
  last_error text,
  created_date timestamptz not null default now()
);

create table public.garmin_daily (
  user_id uuid not null references public.garmin_connections(user_id) on delete cascade,
  date date not null,
  steps integer,
  resting_hr integer,
  avg_stress integer,
  body_battery_high integer,
  body_battery_low integer,
  sleep_seconds integer,
  sleep_score integer,
  hrv_last_night integer,
  hrv_status text,
  raw jsonb not null default '{}'::jsonb,
  updated_date timestamptz not null default now(),
  primary key (user_id, date)
);

create table public.garmin_activities (
  user_id uuid not null references public.garmin_connections(user_id) on delete cascade,
  activity_id bigint not null,
  start_time timestamptz,
  type text,
  name text,
  distance_m numeric,
  duration_s numeric,
  avg_hr integer,
  max_hr integer,
  calories integer,
  training_load numeric,
  raw jsonb not null default '{}'::jsonb,
  primary key (user_id, activity_id)
);

alter table public.garmin_connections enable row level security;
alter table public.garmin_daily enable row level security;
alter table public.garmin_activities enable row level security;

create policy "own garmin connection" on public.garmin_connections for select to authenticated using (user_id = auth.uid());
create policy "own garmin daily" on public.garmin_daily for select to authenticated using (user_id = auth.uid());
create policy "own garmin activities" on public.garmin_activities for select to authenticated using (user_id = auth.uid());

revoke all on public.garmin_connections, public.garmin_daily, public.garmin_activities from anon, authenticated;
grant select on public.garmin_connections, public.garmin_daily, public.garmin_activities to authenticated;
grant all on public.garmin_connections, public.garmin_daily, public.garmin_activities to service_role;

create or replace function public.garmin_save_key(p_user uuid, p_key text)
returns void language plpgsql security definer set search_path to 'public', 'pg_temp'
as $$
declare
  existing uuid;
begin
  select id into existing from vault.secrets where name = 'garmin_key_' || p_user;
  if existing is null then
    perform vault.create_secret(p_key, 'garmin_key_' || p_user);
  else
    perform vault.update_secret(existing, p_key);
  end if;
end;
$$;

create or replace function public.garmin_get_key(p_user uuid)
returns text language sql security definer set search_path to 'public', 'pg_temp'
as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'garmin_key_' || p_user;
$$;

-- Disconnecting (or deleting the account) also removes the stored key.
create or replace function public.garmin_drop_key()
returns trigger language plpgsql security definer set search_path to 'public', 'pg_temp'
as $$
begin
  delete from vault.secrets where name = 'garmin_key_' || old.user_id;
  return old;
end;
$$;

create trigger garmin_drop_key after delete on public.garmin_connections
  for each row execute function public.garmin_drop_key();

create or replace function public.trigger_garmin_sync()
returns void language plpgsql security definer set search_path to 'public', 'pg_temp'
as $$
declare
  secret text;
begin
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'notify_webhook_secret';
  if secret is null then raise exception 'vault secret notify_webhook_secret is missing'; end if;
  perform net.http_post(
    url := 'https://tdxcdvalriekeddahkev.supabase.co/functions/v1/garminSync',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-notify-secret', secret),
    body := '{}'::jsonb
  );
end;
$$;

revoke all on function public.garmin_save_key(uuid, text) from public, anon, authenticated;
revoke all on function public.garmin_get_key(uuid) from public, anon, authenticated;
revoke all on function public.garmin_drop_key() from public, anon, authenticated;
revoke all on function public.trigger_garmin_sync() from public, anon, authenticated;
grant execute on function public.garmin_save_key(uuid, text) to service_role;
grant execute on function public.garmin_get_key(uuid) to service_role;

select cron.schedule('garmin-sync', '15 5,17 * * *', 'select public.trigger_garmin_sync()');

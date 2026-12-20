-- Start the Instagram publisher on time: GitHub's own schedule runs hours late.
-- pg_cron calls the triggerSocialPublish edge function at 16:00 UTC and again at
-- 18:00 UTC as a retry; publish-due.mjs allows one post per 16:00-16:00 window.
-- Uses the existing 'notify_webhook_secret' vault secret.
create extension if not exists pg_cron;

create or replace function public.trigger_social_publish()
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  secret text;
begin
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'notify_webhook_secret';
  if secret is null then raise exception 'vault secret notify_webhook_secret is missing'; end if;
  perform net.http_post(
    url := 'https://tdxcdvalriekeddahkev.supabase.co/functions/v1/triggerSocialPublish',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-notify-secret', secret),
    body := '{}'::jsonb
  );
end;
$$;

revoke all on function public.trigger_social_publish() from public, anon, authenticated;

select cron.schedule('social-publish', '0 16,18 * * *', 'select public.trigger_social_publish()');

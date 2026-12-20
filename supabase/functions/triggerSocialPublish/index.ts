import 'jsr:@supabase/functions-js/edge-runtime.d.ts';

// Starts the "Instagram publisher" GitHub workflow. Called by the pg_cron job
// 'social-publish' (GitHub's own schedule runs hours late). Database-only: the
// caller must send the shared webhook secret. Deploy with --no-verify-jwt.
// Secrets needed: NOTIFY_WEBHOOK_SECRET, GITHUB_DISPATCH_TOKEN (both already set for other functions).
const REPO = Deno.env.get('GITHUB_REPO') ?? 'raphaelitah/raphyzone';

Deno.serve(async (req: Request) => {
  const secret = Deno.env.get('NOTIFY_WEBHOOK_SECRET');
  if (!secret || req.headers.get('x-notify-secret') !== secret) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const token = Deno.env.get('GITHUB_DISPATCH_TOKEN');
  if (!token) return Response.json({ error: 'GITHUB_DISPATCH_TOKEN is not set on the server.' }, { status: 500 });
  const res = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/social-publish.yml/dispatches`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'raphyzone-admin',
    },
    body: JSON.stringify({ ref: 'main' }),
  });
  if (res.status !== 204) return Response.json({ error: `GitHub dispatch failed (${res.status})` }, { status: 502 });
  return Response.json({ ok: true });
});

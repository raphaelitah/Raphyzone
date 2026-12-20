# AGENTS.md

## Project Context

This is a React/Vite app backed by Supabase (auth + database), hosted on Cloudflare Pages and deployed from GitHub. Treat it as user-owned application code, keep changes focused on the user's request, and preserve existing project conventions.

Start with `README.md` for local setup and environment variables.

## Key Files

- `src/`: frontend application source.
- `src/lib/supabaseClient.js`: Supabase client.
- `src/lib/AuthContext.jsx`: auth state and session handling.
- `.env.local`: local-only environment values; never commit secrets.

## Working Notes

- Use `npm run dev` for local development.
- Run the relevant checks from `package.json` (`lint`, `typecheck`, `test:e2e`) before finishing code changes.
- Deploys happen automatically via Cloudflare Pages on push to the connected GitHub branch.
- Instagram posts: `scripts/social/write-week.mjs` writes next week's drafts into `social_posts`. The primary run is the local scheduled task `instagram-weekly-writer` (Fridays 08:00, Claude subscription via the `claude -p` provider in `scripts/social/lib/llm.mjs`; needs the bundled Claude CLI logged in once with `/login`). Pick the model with `SOCIAL_CLAUDE_MODEL` (haiku/sonnet/opus; edit the task prompt). `.github/workflows/social-writer.yml` is the Saturday fallback on free models and only fills missing slots.
  Content rules (since 2026-12-20). The goal is growing the audience: every post closes by asking for a save, share or follow. Five posts a week (`lib/rotation.mjs`): workout on screen (Mon, Fri), training tip carousel (Tue, Sun; topics in `lib/angles.mjs`), app screen recording (Wed). No story reels: every post must give the viewer something to use or see. Reels are 7-15 s including the end card, which alone carries the brand (no pitch sentence). `lib/repetition.mjs` rejects openings and endings used in the last 8 weeks, and workouts from that window are excluded. The writer first records Instagram insights into `social_weekly_metrics` (`lib/metrics.mjs`) and learns from them. Format checks are in `lib/validate.mjs`, tested by `lib/rules.test.mjs`.
  Publishing: the pg_cron job `social-publish` (16:00 and 18:00 UTC) calls the `triggerSocialPublish` edge function (deploy with `--no-verify-jwt`), which starts `social-publish.yml`; GitHub's own schedule there is only a late backup. `publish-due.mjs` sends at most one post per 16:00-16:00 UTC window (`lib/publishWindow.mjs`).
  For A/B tests use `DRY_RUN=1 ONLY_SLOTS=1,2 SOCIAL_SEED=x`. The Claude CLI has no temperature setting (the 0.8 only applies to Groq/Gemini).

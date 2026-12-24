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
- E2E tests write to the live Supabase database, so pending "E2E ..." items appear in admin review while a run is going. Don't cancel a run on `main` mid-test: it skips the cleanup.
- Deploys happen automatically via Cloudflare Pages on push to the connected GitHub branch.
- Instagram posts: `scripts/social/write-week.mjs` writes next week's drafts into `social_posts`. It runs in the cloud: `.github/workflows/social-writer.yml` (Fridays, Saturday retry) writes with Claude through the `CLAUDE_CODE_OAUTH_TOKEN` secret (`claude setup-token`, renew yearly), then renders; `social-redo.yml` shares the step (`.github/actions/write-week`). Without the token both use the free models. Pick the model with `SOCIAL_CLAUDE_MODEL`.
  Content rules (since 2026-12-20). The goal is growing the audience: every post closes by asking for a save, share or follow. Five posts a week (`lib/rotation.mjs`): workout on screen (Mon, Fri), training tip carousel (Tue, Sun; topics in `lib/angles.mjs`), app screen recording (Wed). No story reels: every post must give the viewer something to use or see. Reels are 7-15 s including the end card, which alone carries the brand (no pitch sentence). `lib/repetition.mjs` rejects openings and endings used in the last 8 weeks, and workouts from that window are excluded. The writer first records Instagram insights into `social_weekly_metrics` (`lib/metrics.mjs`) and learns from them. Format checks are in `lib/validate.mjs`, tested by `lib/rules.test.mjs`.
  Publishing: the pg_cron job `social-publish` (16:00 and 18:00 UTC) calls the `triggerSocialPublish` edge function (deploy with `--no-verify-jwt`), which starts `social-publish.yml`; GitHub's own schedule there is only a late backup. `publish-due.mjs` sends at most one post per 16:00-16:00 UTC window (`lib/publishWindow.mjs`).
  For A/B tests use `DRY_RUN=1 ONLY_SLOTS=1,2 SOCIAL_SEED=x`. The Claude CLI has no temperature setting (the 0.8 only applies to Groq/Gemini).
- Garmin sync (since 2026-12-22, admins only while being tried): each user connects a Garmin Personal API key on the Profile page. `supabase/functions/garminSync` (deploy with `--no-verify-jwt`) connects, syncs and disconnects; `_shared/garmin.ts` holds the API calls, following github.com/garmin/connect-personal-api-python. Keys live in Vault (`garmin_key_<user_id>`, service role only) and expire yearly. pg_cron job `garmin-sync` runs at 05:15 and 17:15 UTC. Data is in `garmin_daily` and `garmin_activities` (owner read only). Before opening it to all users: check Garmin's Personal API terms (own data, not third-party apps) and update the privacy policy.
  Sync also runs on app open, page change and return to the app when 15 minutes old or after a saved workout (`src/lib/garminAutoSync.js`). Plausible but uncertain pairs are suggested on `WatchActivityCard` (`suggestMatches`); No or Unlink rules out that pair only (`rejected_session_ids`).
  Matching (since 2026-12-22): each sync links watch activities to completed workouts (`_shared/garminMatch.ts`: same day, run or gym family, unambiguous only). `garmin_activities.session_id` + `link_status`; users link/unlink through the `garmin_link_activity` RPC and the workout detail sheet (`GarminSessionCard`). On linked runs the watch's time and distance headline that sheet (`src/lib/watchHeadline.js`), display only; app data is never overwritten. Recordings with no workout show on Home's current week and on Past weeks as `WatchActivityCard` (rule in `src/lib/watchDays.js`) (type and length only; replaces Rest, never counts as a completed workout).
- Planned day cards (rest, activity, workout) are one component, `PlanSlotCard`, used by Home and Past weeks; pages only pass their own `controls`. Don't write card markup in either page.
- Same weight throughout (since 2026-12-24): `workout_blocks.shared_load`, ticked per block in the block editor. The rule lives only in `src/lib/sharedLoad.js`: dumbbell/kettlebell movements in the block show the lightest of their suggestions, barbell movements likewise. Display only; `assignWorkoutWeights` still computes per exercise. New conditioning workouts need the flag set in their migration.
- Suggested weights (since 2026-12-24): `assignWorkoutWeights` starts from the athlete's latest logged weight for the exercise (moved by its rating, converted for reps) or a newer override; calibration is only for exercises with neither. The rules are in `_shared/weightFormula.ts`, tested by `src/lib/weightFormula.test.js`. The week's plan is recalculated after each completed workout.
- `athlete_profiles.strength_calibration[].pattern` is always a calibration key (`hinge`), never a `movement_pattern` label (`Hinge`); convert with `calibrationKey` (`src/lib/fitness.js`, edge copy in `_shared/calibrationPatterns.ts`).

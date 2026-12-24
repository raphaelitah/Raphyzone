import { test, expect } from '@playwright/test';
import { login, ATHLETE } from './fixtures/auth';
import { makeApiClient } from './fixtures/apiClient';
import { createClient } from '@supabase/supabase-js';

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Watch data can only be written by the service role, so this seeds with it.
test.describe('Watch activities on the dashboard', () => {
  test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, 'needs SUPABASE_SERVICE_ROLE_KEY');
  let service, userId, planId;

  test.beforeAll(async () => {
    service = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
    const api = makeApiClient();
    userId = (await api.auth.signInWithPassword(ATHLETE)).data.user.id;
    const now = new Date();
    const today = iso(now);
    const { data: athlete } = await service.from('athlete_profiles').select('week_start_day').eq('user_id', userId).maybeSingle();
    const firstDay = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].indexOf(athlete?.week_start_day || 'Monday');
    const weekStart = iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() - firstDay + 7) % 7)));
    const existing = await service.from('weekly_plans').select('id').eq('user_id', userId).eq('week_start_date', weekStart);
    if (!existing.data?.length) {
      const day = now.toLocaleDateString('en-US', { weekday: 'long' });
      const plan = await service.from('weekly_plans')
        .insert({ user_id: userId, week_start_date: weekStart, status: 'approved', workouts: [{ day, date: today, slot_type: 'rest' }] })
        .select('id').single();
      if (plan.error) throw new Error(plan.error.message);
      planId = plan.data.id;
    }
    const conn = await service.from('garmin_connections').upsert({ user_id: userId, status: 'needs_key' });
    if (conn.error) throw new Error(conn.error.message);
    const activity = await service.from('garmin_activities').insert({
      user_id: userId, activity_id: 2, name: 'Somewhere Strength', type: 'strength_training', duration_s: 2357.8,
      start_time: now.toISOString(), raw: { startTimeLocal: `${today} 07:00:00` },
    });
    if (activity.error) throw new Error(activity.error.message);
    const before = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
    const older = await service.from('garmin_activities').insert({
      user_id: userId, activity_id: 3, type: 'indoor_cardio', duration_s: 1800,
      start_time: before.toISOString(), raw: { startTimeLocal: `${iso(before)} 07:00:00` },
    });
    if (older.error) throw new Error(older.error.message);
  });

  test.afterAll(async () => {
    if (!userId) return;
    await service.from('garmin_activities').delete().eq('user_id', userId).in('activity_id', [2, 3]);
    await service.from('garmin_connections').delete().eq('user_id', userId);
    if (planId) await service.from('weekly_plans').delete().eq('id', planId);
  });

  test('past weeks show their unmatched recordings too', async ({ page }) => {
    await login(page);
    await page.goto('/plan-history');
    const card = page.getByTestId('watch-activity');
    await expect(card.getByText('Indoor cardio')).toBeVisible();
    await expect(card.getByText('30:00')).toBeVisible();
    await expect(page.getByText('Strength training')).toHaveCount(0);
  });

  test('a plausible match is suggested, and No rules out that pair only', async ({ page }) => {
    // A time nothing else has, so the seeded workout outranks the account's own.
    const CLOCK = '2001-01-01T10:00:00.000Z';
    const session = await service.from('workout_sessions')
      .insert({ user_id: userId, date: iso(new Date()), status: 'completed', workout_name: 'E2E Suggested Workout', start_timestamp: CLOCK }).select('id').single();
    if (session.error) throw new Error(session.error.message);
    const pair = await service.from('garmin_activities').update({ type: 'cardio', start_time: CLOCK }).eq('user_id', userId).eq('activity_id', 2);
    if (pair.error) throw new Error(pair.error.message);
    try {
      await login(page);
      await page.goto('/');
      const suggestion = page.getByTestId('watch-suggestion');
      await expect(suggestion).toContainText('E2E Suggested Workout');
      await suggestion.getByRole('button', { name: 'No', exact: true }).click();
      // Another workout that day may be offered next, never the rejected one.
      await expect(page.getByText('E2E Suggested Workout?')).toHaveCount(0);
      const { data } = await service.from('garmin_activities')
        .select('rejected_session_ids, session_id').eq('user_id', userId).eq('activity_id', 2).single();
      expect(data).toEqual({ rejected_session_ids: [session.data.id], session_id: null });
    } finally {
      await service.from('workout_sessions').delete().eq('id', session.data.id);
      await service.from('garmin_activities').update({ type: 'strength_training' }).eq('user_id', userId).eq('activity_id', 2);
    }
  });

  test('an unmatched recording shows as a simple card instead of rest', async ({ page }, info) => {
    await login(page);
    await page.goto('/');
    const card = page.getByTestId('watch-activity');
    await expect(card.getByText('Strength training')).toBeVisible();
    await expect(card.getByText('39:18')).toBeVisible();
    await expect(page.getByText('Rest day', { exact: true })).toHaveCount(0);
    await card.scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath('week.png') });
    if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/week-${info.project.name}.png` });
  });
});

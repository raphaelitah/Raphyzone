import { test, expect } from '@playwright/test';
import { login, ATHLETE } from './fixtures/auth';
import { makeApiClient } from './fixtures/apiClient';
import { createClient } from '@supabase/supabase-js';

// Watch data can only be written by the service role, so this seeds with it.
test.describe('Garmin workout matching', () => {
  test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, 'needs SUPABASE_SERVICE_ROLE_KEY');
  const name = `E2E watch match ${Date.now()}`;
  let service, userId, sessionId;

  test.beforeAll(async () => {
    service = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
    const api = makeApiClient();
    userId = (await api.auth.signInWithPassword(ATHLETE)).data.user.id;
    const date = new Date().toISOString().slice(0, 10);
    const session = await service.from('workout_sessions')
      .insert({ user_id: userId, date, status: 'completed', workout_name: name }).select('id').single();
    if (session.error) throw new Error(session.error.message);
    sessionId = session.data.id;
    const conn = await service.from('garmin_connections').upsert({ user_id: userId, status: 'needs_key' });
    if (conn.error) throw new Error(conn.error.message);
    const activity = await service.from('garmin_activities').insert({
      user_id: userId, activity_id: 1, name: 'Strength', type: 'strength_training', duration_s: 3600, avg_hr: 131,
      session_id: sessionId, link_status: 'auto', raw: { startTimeLocal: `${date} 07:00:00` },
    });
    if (activity.error) throw new Error(activity.error.message);
  });

  test.afterAll(async () => {
    if (!sessionId) return;
    await service.from('garmin_connections').delete().eq('user_id', userId);
    await service.from('workout_sessions').delete().eq('id', sessionId);
  });

  test('shows the watch data, and the match can be removed and restored', async ({ page }) => {
    await login(page);
    await page.goto('/progress');
    await page.getByText(name).first().click();
    const card = page.getByTestId('garmin-session');
    await expect(card.getByText('From your watch')).toBeVisible();
    await expect(card.getByText('131')).toBeVisible();
    await card.getByRole('button', { name: /Unlink/ }).click();
    await expect(card.getByText('On your watch that day')).toBeVisible();
    await card.getByRole('button', { name: 'Link' }).click();
    await expect(card.getByText('From your watch')).toBeVisible();
  });

  test('on a run, the watch time and distance are the headline', async ({ page }) => {
    const run = await service.from('garmin_activities')
      .update({ type: 'running', duration_s: 2357.8, distance_m: 7012 }).eq('user_id', userId).eq('activity_id', 1);
    if (run.error) throw new Error(run.error.message);
    await login(page);
    await page.goto('/progress');
    await page.getByText(name).first().click();
    await expect(page.getByTestId('session-time')).toContainText('39:18');
    await expect(page.getByTestId('session-distance')).toContainText('7.01 km');
  });
});

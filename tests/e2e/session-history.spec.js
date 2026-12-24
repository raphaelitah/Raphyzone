import { test, expect } from '@playwright/test';
import { login, ATHLETE } from './fixtures/auth';
import { makeApiClient } from './fixtures/apiClient';

test.describe('Workout history in the session sheet', () => {
  const name = `E2E history ${Date.now()}`;
  let api;
  const ids = [];

  test.beforeAll(async () => {
    api = makeApiClient();
    const userId = (await api.auth.signInWithPassword(ATHLETE)).data.user.id;
    const workout = await api.from('workouts').select('id').limit(1).single();
    if (workout.error) throw new Error(workout.error.message);
    for (const [date, km] of [['2020-03-01', 5.5], ['2020-03-08', 7.25]]) {
      const session = await api.from('workout_sessions')
        .insert({ user_id: userId, workout_id: workout.data.id, date, status: 'completed', workout_name: name }).select('id').single();
      if (session.error) throw new Error(session.error.message);
      ids.push(session.data.id);
      const run = await api.from('exercise_sessions')
        .insert({ user_id: userId, workout_session_id: session.data.id, exercise_id: 'E2E_RUN', exercise_name: 'Run', distance_km: km, sets: 1, duration_seconds: 3600 });
      if (run.error) throw new Error(run.error.message);
    }
  });

  test.afterAll(async () => {
    if (!ids.length) return;
    await api.from('exercise_sessions').delete().in('workout_session_id', ids);
    await api.from('workout_sessions').delete().in('id', ids);
  });

  test('a history card shows the distance and opens that day', async ({ page }, info) => {
    await login(page);
    await page.goto('/progress');
    await page.getByText(name).first().click();
    const cards = page.getByTestId('history-session');
    const first = cards.filter({ hasText: '01/03/2020' });
    const second = cards.filter({ hasText: '08/03/2020' });
    await expect(first).toContainText('5.5 km');
    await expect(second).toContainText('7.25 km');
    const openedOn = (await first.getAttribute('aria-current')) ? first : second;
    const other = openedOn === first ? second : first;
    await expect(other).toContainText('1 exercise');
    await other.click();
    await expect(page.getByRole('button', { name: /Back to/ })).toBeVisible();
    await expect(other).toContainText('Viewing');
    await other.scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath('history.png') });
    await page.getByRole('button', { name: /Back to/ }).click();
    await expect(openedOn).toContainText('Viewing');
  });
});

import { test, expect } from '@playwright/test';
import { login, ADMIN } from './fixtures/auth';

test.describe('Garmin connection', () => {
  test('is hidden from non-admins', async ({ page }) => {
    await login(page);
    await page.goto('/profile');
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
    await expect(page.getByTestId('garmin-card')).toHaveCount(0);
  });

  test('admin sees the card and a bad key is refused', async ({ page }) => {
    await login(page, ADMIN);
    await page.goto('/profile');
    const card = page.getByTestId('garmin-card');
    await card.getByLabel('Garmin API key').fill('not-a-real-key');
    await card.getByRole('button', { name: 'Connect' }).click();
    await expect(page.getByText('Garmin rejected this API key.')).toBeVisible({ timeout: 20000 });
    await expect(card.getByText('Not connected')).toBeVisible();
  });
});

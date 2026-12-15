/**
 * AUI-016 no fake data: when the API fails, screens show an error, never sample figures.
 * Signs in first, then makes every API call fail except the session check (/api/auth/me) and reloads each screen.
 * (When the session check itself fails the app signs the admin out: reported separately.)
 */
import { test, expect } from '@playwright/test';
import { API, expectSignedIn, signIn } from '../lib/qa';

const SCREENS = ['/dashboard', '/academy/payments', '/academy/courses', '/academy/institutions', '/academy/schedule/live-classes', '/academy/audit-log', '/academy/payment-settings', '/academy/fees/defaulters'];
const SAMPLE = /\b(128|24)\b.*(students|teachers)|John Doe|Jane Doe|Sample (Student|Course)|Lorem ipsum|demo data|Guardian \/ Parent|1,42,500|142,500|96\.4%/i;

test('AUI-016 failing API shows errors, never sample data', async ({ page }) => {
  test.setTimeout(180_000);
  await signIn(page, 'super');
  await expectSignedIn(page);
  await page.route(`${API}/api/**`, (route) => route.request().url().includes('/api/auth/me') ? route.continue() : route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ success: false, message: 'QA: service unavailable' }) }));

  const noError: string[] = [];
  for (const path of SCREENS) {
    await page.goto(path);
    await page.waitForTimeout(2500);
    const text = await page.locator('body').innerText();
    expect(text, `${path} shows sample data`).not.toMatch(SAMPLE);
    const shown = await page.getByRole('alert').count() + (/(could not|couldn't|failed|unavailable|error|try again)/i.test(text) ? 1 : 0);
    if (!shown) noError.push(path);
  }
  expect(noError, 'screens that show no error when the API fails').toEqual([]);
});

test('AUI-016 an outage during the session check keeps the admin signed in; a rejected token signs out', async ({ page }) => {
  await signIn(page, 'admin');
  await expectSignedIn(page);

  await page.route(`${API}/api/auth/me`, (route) => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ success: false, message: 'QA outage' }) }));
  await page.reload();
  await expect(page.getByRole('alert').filter({ hasText: /server returned an error \(503\)/ })).toBeVisible({ timeout: 15_000 });
  await expect(page).toHaveURL(/\/dashboard$/);
  expect(await page.evaluate(() => localStorage.getItem('edupye_admin_token'))).not.toBeNull();

  // Server back: Retry clears the banner.
  await page.unroute(`${API}/api/auth/me`);
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.getByRole('alert').filter({ hasText: /server returned an error/ })).toHaveCount(0);

  // A rejected token still ends the session.
  await page.route(`${API}/api/auth/me`, (route) => route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ success: false, message: 'Session expired' }) }));
  await page.reload();
  await expect(page.locator('input[type="password"]')).toBeVisible({ timeout: 15_000 });
  expect(await page.evaluate(() => localStorage.getItem('edupye_admin_token'))).toBeNull();
});

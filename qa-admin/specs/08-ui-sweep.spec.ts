/**
 * AUI-015 UI sweep: each admin screen at desktop, tablet and mobile widths. Checks for console errors,
 * 5xx responses, unauthenticated admin calls and horizontal page overflow.
 */
import { test, expect } from '@playwright/test';
import { expectSignedIn, signIn, watch } from '../lib/qa';

const SCREENS = [
  '/dashboard', '/academy/dashboard', '/academy/students', '/academy/tuition',
  '/academy/schedule/live-classes', '/academy/payments', '/academy/analytics', '/academy/enrollments', '/academy/courses',
  '/academy/providers', '/academy/institutions', '/academy/researchers', '/academy/audit-log', '/academy/payment-settings',
  '/academy/fees/defaulters',
];
const SIZES = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet', width: 820, height: 1180 },
  { name: 'mobile', width: 390, height: 844 },
];

for (const size of SIZES) {
  test(`AUI-015 sweep at ${size.name}`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: size.width, height: size.height });
    const w = watch(page);
    await signIn(page, 'super');
    await expectSignedIn(page);
    const overflow: string[] = [];
    for (const path of SCREENS) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (wide > 8) overflow.push(`${path} (+${wide}px)`);
    }
    expect(w.failed, '5xx responses').toEqual([]);
    expect(w.consoleErrors, 'console errors').toEqual([]);
    expect(w.apiCalls.filter((a) => a.url.startsWith('/api/admin') && !a.auth), 'admin calls without a token').toEqual([]);
    test.info().annotations.push({ type: 'overflow', description: overflow.join(', ') || 'none' });
    expect(overflow, 'page wider than the viewport').toEqual([]);
  });
}

test('AUI-015 on a phone the Academy menu is a drawer that opens, navigates and closes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page, 'admin');
  await expectSignedIn(page);
  await page.goto('/academy/dashboard');
  const nav = page.locator('#academy-nav');
  await expect(nav).toBeHidden();
  await page.getByRole('button', { name: 'Open navigation menu' }).click();
  await expect(nav).toBeVisible();
  await nav.getByText('Payment Verification', { exact: true }).click();
  await expect(page).toHaveURL(/\/academy\/payments$/);
  await expect(nav).toBeHidden();
  await page.getByRole('button', { name: 'Open navigation menu' }).click();
  await page.keyboard.press('Escape');
  await expect(nav).toBeHidden();
});

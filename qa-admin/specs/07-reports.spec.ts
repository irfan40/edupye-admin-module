/**
 * AUI-014 reports: Academy reports are print-only (window.print, no file export). Check they load with
 * authenticated data and no errors, that Print is invoked, and that the audit log and payment settings work.
 * Attendance and results are read-only reports per programme (teachers record them in the EduPye app);
 * Print is enabled once a programme is chosen.
 */
import { test, expect } from '@playwright/test';
import { expectSignedIn, signIn, watch } from '../lib/qa';

test('AUI-014 report screens load and print', async ({ page }) => {
  await page.addInitScript(() => {
    (window as any).__printCalls = 0;
    window.print = () => { (window as any).__printCalls += 1; };
  });
  const w = watch(page);
  await signIn(page, 'admin');
  await expectSignedIn(page);

  for (const [path, heading] of [
    ['/academy/academics/attendance-report', /Attendance report/],
    ['/academy/academics/results-report', /Results report/],
  ] as const) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: heading })).toBeVisible({ timeout: 20_000 });
    const picker = page.getByLabel('Programme');
    const options = await picker.locator('option').count();
    const print = page.getByRole('button', { name: /Print/ });
    if (options > 1) {
      await picker.selectOption({ index: 1 });
      await expect(print).toBeEnabled({ timeout: 20_000 });
      const before = await page.evaluate(() => (window as any).__printCalls);
      await print.click();
      expect(await page.evaluate(() => (window as any).__printCalls)).toBe(before + 1);
    } else {
      await expect(print).toBeDisabled();
    }
  }

  // Old entry screens and payroll pages are gone; their links open the reports, never an entry form.
  await page.goto('/academy/academics/marks-entry');
  await expect(page.getByRole('heading', { name: /Results report/ })).toBeVisible({ timeout: 20_000 });

  for (const path of ['/academy/finance/reports', '/academy/analytics', '/academy/enrollments', '/academy/students/session-report']) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('alert').filter({ hasText: /not available for your role/i })).toHaveCount(0);
  }

  await page.goto('/academy/audit-log');
  await expect(page.locator('body')).toContainText(/admin\.|No entries/i, { timeout: 20_000 });

  await page.goto('/academy/payment-settings');
  await expect(page.locator('body')).toContainText(/Environment|environment/, { timeout: 20_000 });
  // The account number is never shown in full.
  await expect(page.locator('body')).not.toContainText(/\b\d{9,18}\b/);

  expect(w.apiCalls.filter((a) => a.url.startsWith('/api/admin')).every((a) => a.auth)).toBe(true);
  expect(w.failed).toEqual([]);
  expect(w.consoleErrors).toEqual([]);
});

/**
 * AUI-003 dashboard figures match the database; every request carries Authorization; no fallback numbers.
 */
import { test, expect } from '@playwright/test';
import { db, expectSignedIn, registerLearner, seedPaidCourse, signIn, submitPayment, watch } from '../lib/qa';

test('AUI-003 dashboard figures and work queues match the database', async ({ page }) => {
  const learner = await registerLearner('Dash Learner');
  const { courseId } = await seedPaidCourse('Dashboard Course', 1200);
  await submitPayment(learner.token, courseId);

  const w = watch(page);
  await signIn(page, 'admin');
  await expectSignedIn(page);
  await expect(page.getByText('Needs attention')).toBeVisible();
  await expect(page.getByText('Verified payments')).toBeVisible({ timeout: 15_000 });

  const { c } = await db();
  const pending = await c('paymentsubmissions').countDocuments({ status: 'PENDING_VERIFICATION' });
  await expect(page.getByRole('button', { name: `Payments to verify: ${pending}` })).toBeVisible();

  const students = await c('users').countDocuments({
    adminRole: null,
    $or: [{ role: { $in: ['student', 'learner', 'personal'] } }, { activeRole: { $in: ['student', 'learner', 'personal'] } }, { userType: { $in: ['student', 'learner', 'personal'] } }, { roles: { $in: ['student', 'learner', 'personal'] } }],
  });
  const studentCard = page.locator('.card', { hasText: 'Total Students' });
  await expect(studentCard.locator('.value')).toHaveText(String(students));
  // The fallback figures the dashboard used to show (I-1) never appear.
  for (const fake of ['128', '24']) await expect(studentCard.locator('.value')).not.toHaveText(fake);

  const dashboardCalls = w.apiCalls.filter((a) => a.url.startsWith('/api/admin/edupye-analytics') || a.url.startsWith('/api/admin/dashboard/overview'));
  expect(dashboardCalls.length).toBeGreaterThanOrEqual(2);
  expect(dashboardCalls.every((a) => a.auth && a.status === 200)).toBe(true);
  expect(w.failed).toEqual([]);
  expect(w.consoleErrors).toEqual([]);
});

test('AUI-003 Tuition Ops sees tuition queues but no money', async ({ page }) => {
  await signIn(page, 'ops');
  await expectSignedIn(page);
  await expect(page.getByRole('button', { name: /^Payments to verify: \d+$/ })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Verified payments')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Institutions to approve/ })).toHaveCount(0);
});

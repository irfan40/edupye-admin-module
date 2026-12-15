/**
 * AUI-010 learner pays → admin views the screenshot → approves → paid enrolment → lesson access.
 * AUI-011 reject with a reason; a second decision is refused (409).
 * AUI-012 (D-6): Tuition Ops may verify; Staff and learners may not.
 */
import { test, expect } from '@playwright/test';
import { apiAs, db, expectSignedIn, registerLearner, seedPaidCourse, signIn, submitPayment, watch } from '../lib/qa';

test('AUI-010 approve through the UI grants paid access', async ({ page }) => {
  const { courseId, lessonId } = await seedPaidCourse('QA Approve Course', 1499);
  const learner = await registerLearner('Pia Payer');
  const { id, utr } = await submitPayment(learner.token, courseId);

  const learnerApi = await apiAs({ token: learner.token });
  expect((await learnerApi.get(`/api/courses/${courseId}/lessons/${lessonId}/access`)).status(), 'no access before approval').toBe(403);

  const w = watch(page);
  await signIn(page, 'admin');
  await expectSignedIn(page);
  await page.goto('/academy/payments');
  await page.getByRole('button', { name: `Open payment ${utr}` }).click();
  const img = page.getByAltText('Payment screenshot uploaded by the learner');
  await expect(img).toBeVisible({ timeout: 15_000 });
  expect(await img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);

  const decided = page.waitForResponse((r) => r.url().includes(`/tuition/payments/${id}/review`));
  await page.getByRole('button', { name: /^Approve ₹/ }).click();
  expect((await decided).status()).toBe(200);

  const { c, oid } = await db();
  const sub = await c('paymentsubmissions').findOne({ _id: oid(id) });
  expect(sub!.status).toBe('APPROVED');
  expect(sub!.reviewedBy).toBeTruthy();
  const enr = await c('enrollments').findOne({ course: oid(courseId), learner: oid(learner.id) });
  expect(enr, 'paid enrolment created').toBeTruthy();

  expect((await learnerApi.get(`/api/courses/${courseId}/lessons/${lessonId}/access`)).status(), 'access after approval').toBe(200);
  await learnerApi.dispose();
  expect(w.failed).toEqual([]);
});

test('AUI-011 reject needs a reason, is persisted, and a second decision is refused', async ({ page }) => {
  const { courseId } = await seedPaidCourse('QA Reject Course', 799);
  const learner = await registerLearner('Ravi Rejected');
  const { id, utr } = await submitPayment(learner.token, courseId);

  await signIn(page, 'admin');
  await expectSignedIn(page);
  await page.goto('/academy/payments');
  await page.getByRole('button', { name: `Open payment ${utr}` }).click();
  await page.getByRole('button', { name: 'Reject…' }).click();
  await expect(page.getByRole('button', { name: 'Reject payment' })).toBeDisabled();
  await page.getByRole('dialog').locator('textarea').fill('UTR not found in bank statement');
  const decided = page.waitForResponse((r) => r.url().includes(`/tuition/payments/${id}/review`));
  await page.getByRole('button', { name: 'Reject payment' }).click();
  expect((await decided).status()).toBe(200);

  const { c, oid } = await db();
  const sub = await c('paymentsubmissions').findOne({ _id: oid(id) });
  expect(sub!.status).toBe('REJECTED');
  expect(sub!.rejectionReason).toBe('UTR not found in bank statement');
  expect(await c('enrollments').countDocuments({ course: oid(courseId), learner: oid(learner.id) })).toBe(0);

  const admin = await apiAs('admin');
  const again = await admin.post(`/api/admin/tuition/payments/${id}/review`, { data: { decision: 'approve' } });
  expect(again.status()).toBe(409);
  await admin.dispose();
});

test('AUI-012 who may verify payments (D-6)', async () => {
  const { courseId } = await seedPaidCourse('QA Roles Course', 500);
  const learner = await registerLearner('Lia Learner');
  const { id } = await submitPayment(learner.token, courseId);

  const staff = await apiAs('staff');
  expect((await staff.get('/api/admin/tuition/payments')).status()).toBe(403);
  expect((await staff.post(`/api/admin/tuition/payments/${id}/review`, { data: { decision: 'approve' } })).status()).toBe(403);
  await staff.dispose();

  const asLearner = await apiAs({ token: learner.token });
  expect([401, 403]).toContain((await asLearner.get('/api/admin/tuition/payments')).status());
  expect([401, 403]).toContain((await asLearner.post(`/api/admin/tuition/payments/${id}/review`, { data: { decision: 'approve' } })).status());
  await asLearner.dispose();

  const ops = await apiAs('ops');
  expect((await ops.get('/api/admin/tuition/payments')).status()).toBe(200);
  const ok = await ops.post(`/api/admin/tuition/payments/${id}/review`, { data: { decision: 'approve' } });
  expect(ok.status(), await ok.text()).toBe(200);
  await ops.dispose();
});

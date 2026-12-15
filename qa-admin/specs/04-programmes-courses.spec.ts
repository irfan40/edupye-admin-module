/**
 * AUI-006 programmes: create, assign a teacher, enrol a student, edit, delete (archive when it has history).
 * AUI-007 courses (D-2): list all, unpublish with a reason (locks the course), approve a provider. Enforced by the backend.
 */
import { test, expect } from '@playwright/test';
import { apiAs, db, expectSignedIn, seedPaidCourse, signIn, watch } from '../lib/qa';

test('AUI-006 programme lifecycle', async () => {
  const { c, oid } = await db();
  const now = new Date();
  const teacher = String((await c('users').insertOne({ email: `pt.${Date.now()}@qa.test`, name: 'Prog Teacher', userType: 'teacher', activeRole: 'teacher', roles: ['teacher'], tuitionApprovalStatus: 'approved', status: 'Active', adminRole: null, createdAt: now, updatedAt: now })).insertedId);
  const student = String((await c('users').insertOne({ email: `ps.${Date.now()}@qa.test`, name: 'Prog Student', userType: 'student', activeRole: 'student', roles: ['student'], tuitionApprovalStatus: 'approved', status: 'Active', adminRole: null, createdAt: now, updatedAt: now })).insertedId);
  const api = await apiAs('ops');

  const created = await api.post('/api/admin/tuition/programs', { data: { title: 'QA Physics Batch', subject: 'Physics', grade: 'Class 11', schedule: [{ day: 'Monday', startTime: '17:00', endTime: '18:00' }] } });
  const body = await created.json();
  expect([200, 201], JSON.stringify(body)).toContain(created.status());
  const id = String(body.data?._id || body.program?._id || body._id);
  expect((await api.post(`/api/admin/tuition/programs/${id}/teachers`, { data: { teacherIds: [teacher] } })).status()).toBe(200);
  expect((await api.post(`/api/admin/tuition/programs/${id}/students`, { data: { studentIds: [student] } })).status()).toBe(200);
  expect((await api.put(`/api/admin/tuition/programs/${id}`, { data: { title: 'QA Physics Batch (edited)' } })).status()).toBe(200);

  let prog = await c('tuitionprograms').findOne({ _id: oid(id) });
  expect(prog!.title).toBe('QA Physics Batch (edited)');
  expect(prog!.teacherIds.map(String)).toContain(teacher);
  expect(prog!.enrolledStudentIds.map(String)).toContain(student);

  // Phase 4 decision: a programme with students is archived, not deleted.
  const del = await api.delete(`/api/admin/tuition/programs/${id}`);
  expect(del.status()).toBe(200);
  expect((await del.json()).archived).toBe(true);
  prog = await c('tuitionprograms').findOne({ _id: oid(id) });
  expect(prog!.status).toBe('archived');

  // An empty programme is deleted for real.
  const empty = await (await api.post('/api/admin/tuition/programs', { data: { title: 'QA Empty', subject: 'Maths' } })).json();
  const emptyId = String(empty.data?._id || empty.program?._id || empty._id);
  expect((await (await api.delete(`/api/admin/tuition/programs/${emptyId}`)).json()).archived).toBe(false);
  expect(await c('tuitionprograms').countDocuments({ _id: oid(emptyId) })).toBe(0);
  await api.dispose();
});

test('AUI-007 courses: list, unpublish with a reason (locks), provider approval', async ({ page }) => {
  const { courseId } = await seedPaidCourse('QA Takedown Course', 999);
  const { c, oid } = await db();
  const now = new Date();
  const pendingProvider = String((await c('users').insertOne({ email: `pp.${Date.now()}@qa.test`, name: 'Pending Provider', userType: 'teacher', activeRole: 'teacher', roles: ['teacher'], providerApprovalStatus: 'pending', status: 'Active', adminRole: null, createdAt: now, updatedAt: now })).insertedId);

  const w = watch(page);
  await signIn(page, 'admin');
  await expectSignedIn(page);
  await page.goto('/academy/courses');
  await expect(page.locator('body')).toContainText('QA Takedown Course', { timeout: 20_000 });

  const admin = await apiAs('admin');
  expect((await admin.patch(`/api/admin/courses/${courseId}/status`, { data: { status: 'draft' } })).status()).toBe(400); // reason required
  const down = await admin.patch(`/api/admin/courses/${courseId}/status`, { data: { status: 'draft', reason: 'QA: copyright complaint', expectedStatus: 'published' } });
  expect(down.status(), await down.text()).toBe(200);
  const course = await c('courses').findOne({ _id: oid(courseId) });
  expect(course!.status).toBe('draft');
  expect(course!.adminLock?.reason).toBe('QA: copyright complaint');

  const approve = await admin.patch(`/api/admin/providers/${pendingProvider}/approval`, { data: { decision: 'approved', expectedStatus: 'pending' } });
  expect(approve.status(), await approve.text()).toBe(200);
  expect((await c('users').findOne({ _id: oid(pendingProvider) }))!.providerApprovalStatus).toBe('approved');

  // Tuition Ops cannot manage courses (backend-enforced).
  const ops = await apiAs('ops');
  expect((await ops.patch(`/api/admin/courses/${courseId}/status`, { data: { status: 'published' } })).status()).toBe(403);
  await ops.dispose();
  await admin.dispose();
  expect(w.failed).toEqual([]);
});

test('AUI-006 D-4: enrolment into a paid batch is flagged, and an Admin waives the fee with a reason', async ({ page }) => {
  const { c, oid } = await db();
  const now = new Date();
  const student = String((await c('users').insertOne({ email: `fee.${Date.now()}@qa.test`, name: 'Farah Feeless', userType: 'student', activeRole: 'student', roles: ['student'], tuitionApprovalStatus: 'approved', status: 'Active', adminRole: null, createdAt: now, updatedAt: now })).insertedId);
  const prog = (await c('tuitionprograms').insertOne({ title: 'QA Paid Batch', code: `PRG-${Date.now()}`, subject: 'Maths', schedule: [], teacherIds: [], enrolledStudentIds: [], feeWaivers: [], status: 'active', timezone: 'Asia/Kolkata', createdAt: now, updatedAt: now })).insertedId;
  await c('academyfeestructures').insertOne({ programId: prog, className: 'Class 12', title: 'Monthly', amount: 2500, billingType: 'Monthly', session: '2026-27', createdAt: now, updatedAt: now });

  // Tuition Ops may enrol; the server says no fee is recorded yet.
  const ops = await apiAs('ops');
  const enrol = await ops.post(`/api/admin/tuition/programs/${prog}/students`, { data: { studentIds: [student] } });
  expect(enrol.status(), await enrol.text()).toBe(200);
  expect((await enrol.json()).message).toMatch(/no fee recorded/);
  await ops.dispose();

  const w = watch(page);
  await signIn(page, 'admin');
  await expectSignedIn(page);
  await expect(page.getByRole('button', { name: /Students with no fee recorded: 1/ })).toBeVisible({ timeout: 20_000 });

  await page.goto('/academy/fees/defaulters');
  const panel = page.locator('section[aria-labelledby="fees-not-recorded-title"]');
  await expect(panel).toContainText('Farah Feeless', { timeout: 20_000 });
  await panel.getByRole('button', { name: 'Waive fee for Farah Feeless in QA Paid Batch' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: 'Waive fee' })).toBeDisabled();
  await dialog.getByLabel('Reason').fill('Merit scholarship (QA)');
  const saved = page.waitForResponse((r) => r.url().includes('/fee-waivers') && r.request().method() === 'POST');
  await dialog.getByRole('button', { name: 'Waive fee' }).click();
  expect((await saved).status()).toBe(200);
  await expect(panel).toContainText('Every student in a paid batch has a fee recorded or waived.');

  const p = await c('tuitionprograms').findOne({ _id: oid(String(prog)) });
  expect(p!.feeWaivers[0].reason).toBe('Merit scholarship (QA)');
  expect(await c('auditlogs').countDocuments({ action: 'admin.tuition_fee_waived', 'target.id': String(prog) })).toBe(1);
  expect(w.failed).toEqual([]);
});

/**
 * AUI-008 live classes: rooms left open are visible; chat is never shown; read-only; no media join.
 *   (The 1:1 tuition sessions list was removed in step 3, 2026-12-15: programmes only.)
 * AUI-009 institutions: approve a pending EduPye institution (Institution.status).
 */
import { test, expect } from '@playwright/test';
import { db, expectSignedIn, signIn, watch } from '../lib/qa';

test('AUI-008 live rooms, read-only', async ({ page }) => {
  const { c } = await db();
  const now = new Date();
  const teacher = (await c('users').insertOne({ email: `st.${Date.now()}@qa.test`, name: 'Sched Teacher', userType: 'teacher', activeRole: 'teacher', roles: ['teacher'], status: 'Active', adminRole: null, createdAt: now, updatedAt: now })).insertedId;
  const student = (await c('users').insertOne({ email: `ss.${Date.now()}@qa.test`, name: 'Sched Student', userType: 'student', activeRole: 'student', roles: ['student'], status: 'Active', adminRole: null, createdAt: now, updatedAt: now })).insertedId;
  await c('liveclasssessions').insertOne({ title: 'QA Room Left Open', hostId: teacher, hostRole: 'teacher', status: 'live', sessionType: 'smartboard_ad_hoc', authorizedStudentIds: [student], activeParticipants: [], attendanceLogs: [], chatMessages: [{ id: 'c1', senderId: 'x', senderName: 'X', senderRole: 'student', text: 'QA private chat', timestamp: now }], startedAt: new Date(Date.now() - 9 * 3600000), settings: {}, createdAt: now, updatedAt: now });

  const w = watch(page);
  await signIn(page, 'ops');
  await expectSignedIn(page);
  await page.goto('/academy/schedule/live-classes');
  await expect(page.locator('body')).toContainText('QA Room Left Open', { timeout: 20_000 });
  await expect(page.locator('body')).toContainText('Left open');
  await expect(page.locator('body')).not.toContainText('QA private chat');
  // Read-only oversight: no way to join the room or its media from the admin app.
  await expect(page.getByRole('button', { name: /join|enter room|watch/i })).toHaveCount(0);
  await expect(page.getByRole('link', { name: /join|enter room|watch/i })).toHaveCount(0);
  expect(w.apiCalls.filter((a) => /\/api\/admin\/tuition\/live-classes/.test(a.url)).every((a) => a.auth)).toBe(true);
  expect(w.failed).toEqual([]);
});

test('AUI-009 approving a pending EduPye institution', async ({ page }) => {
  const { c, oid } = await db();
  const now = new Date();
  const owner = (await c('users').insertOne({ email: `io.${Date.now()}@qa.test`, name: 'Inst Owner', userType: 'institution', activeRole: 'institution', roles: ['institution'], status: 'Active', adminRole: null, createdAt: now, updatedAt: now })).insertedId;
  const inst = (await c('institutions').insertOne({ name: 'QA Pending Academy', slug: `qa-pa-${Date.now()}`, institutionType: 'school', owner, status: 'pending', settings: {}, createdAt: now, updatedAt: now })).insertedId;

  const w = watch(page);
  await signIn(page, 'admin');
  await expectSignedIn(page);
  await page.goto('/academy/institutions');
  await page.getByRole('button', { name: 'Open QA Pending Academy' }).click();
  await expect(page.getByRole('dialog')).toContainText('Inst Owner');
  const decided = page.waitForResponse((r) => r.url().endsWith('/status') && r.request().method() === 'PATCH');
  await page.getByRole('button', { name: 'Approve', exact: true }).click();
  expect((await decided).status()).toBe(200);
  await expect(page.getByRole('dialog')).toContainText('Last decision');

  const saved = await c('institutions').findOne({ _id: inst });
  expect(saved!.status).toBe('active');
  expect(saved!.statusChangedBy).toBeTruthy();
  expect(await c('auditlogs').countDocuments({ action: 'admin.institution_approve', 'target.id': String(inst) })).toBe(1);
  expect(oid(String(inst))).toBeTruthy();
  expect(w.failed).toEqual([]);
});

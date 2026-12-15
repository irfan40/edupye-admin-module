/**
 * AUI-004 students: admission → approve → revoke → restore (no shared password; transitions persisted).
 * AUI-005 teachers: interview → accept; reject with a reason (persisted).
 */
import { test, expect } from '@playwright/test';
import { apiAs, db, expectSignedIn, signIn, watch } from '../lib/qa';

test('AUI-004 student admission, approval, revoke and restore', async ({ page }) => {
  const api = await apiAs('ops');
  const email = `admit.${Date.now()}@qa.test`;
  const created = await api.post('/api/admin/tuition/students', { data: { name: 'Asha Admitted', email } });
  const body = await created.json();
  expect(created.status(), JSON.stringify(body)).toBe(201);
  // S-02: no shared or echoed password.
  expect(JSON.stringify(body)).not.toMatch(/"password"\s*:\s*"[^"]+"/i);

  const { c } = await db();
  const user = await c('users').findOne({ email });
  expect(user).toBeTruthy();
  const id = String(user!._id);

  expect((await api.patch(`/api/admin/tuition/students/${id}/approve`, { data: { status: 'approved' } })).status()).toBe(200);
  expect((await c('users').findOne({ email }))!.tuitionApprovalStatus).toBe('approved');
  expect((await api.patch(`/api/admin/tuition/users/${id}/revoke`, { data: { reason: 'QA revoke check' } })).status()).toBe(200);
  expect((await c('users').findOne({ email }))!.tuitionApprovalStatus).toBe('revoked');
  expect((await api.patch(`/api/admin/tuition/users/${id}/restore`, { data: {} })).status()).toBe(200);
  expect((await c('users').findOne({ email }))!.tuitionApprovalStatus).toBe('approved');
  await api.dispose();

  const w = watch(page);
  await signIn(page, 'ops');
  await expectSignedIn(page);
  await page.goto('/academy/tuition');
  await page.getByText('Students & Enrollments', { exact: false }).first().click();
  await expect(page.locator('body')).toContainText('Asha Admitted', { timeout: 20_000 });
  expect(w.failed).toEqual([]);
});

test('AUI-005 teacher interview, acceptance and rejection are persisted', async () => {
  const { c } = await db();
  const now = new Date();
  const mk = async (name: string) =>
    String((await c('users').insertOne({ email: `${name.toLowerCase().replace(/\s/g, '.')}.${Date.now()}@qa.test`, name, userType: 'teacher', activeRole: 'teacher', roles: ['teacher'], tuitionApprovalStatus: 'pending', status: 'Active', adminRole: null, createdAt: now, updatedAt: now })).insertedId);
  const good = await mk('Tara Teacher');
  const bad = await mk('Rex Rejected');
  const api = await apiAs('ops');

  const interview = await api.patch(`/api/admin/tuition/teachers/${good}/interview`, { data: { interviewDate: new Date(Date.now() + 86400000).toISOString(), interviewNotes: 'QA interview' } });
  expect(interview.status(), await interview.text()).toBe(200);
  const accept = await api.patch(`/api/admin/tuition/teachers/${good}/accept`, { data: { notes: 'QA accepted' } });
  expect(accept.status(), await accept.text()).toBe(200);
  const reject = await api.patch(`/api/admin/tuition/teachers/${bad}/reject`, { data: { reason: 'QA: documents unreadable' } });
  expect(reject.status(), await reject.text()).toBe(200);
  await api.dispose();

  const { oid } = await db();
  expect((await c('users').findOne({ _id: oid(good) }))!.tuitionApprovalStatus).toBe('approved');
  expect((await c('users').findOne({ _id: oid(bad) }))!.tuitionApprovalStatus).toBe('rejected');
});

/**
 * AUI-001 sign-in per role, wrong password, locked account, expired/invalid session.
 * AUI-002 a role opening a module it may not use: blocked in the UI and refused (403) by the API.
 * AUI-013 Tuition Ops / Admin cannot remove or lock an Admin or the Super Admin.
 */
import { test, expect } from '@playwright/test';
import { API, apiAs, credsFor, db, expectSignedIn, signIn, tokenFor, watch } from '../lib/qa';

test.describe('AUI-001 sign-in', () => {
  for (const role of ['super', 'admin', 'ops', 'staff'] as const) {
    test(`${role} signs in through the login form and lands on the dashboard`, async ({ page }) => {
      const w = watch(page);
      await signIn(page, role);
      await expectSignedIn(page);
      expect(w.failed).toEqual([]);
    });
  }

  test('wrong password is refused with a message, and no session is stored', async ({ page }) => {
    const { user } = credsFor('admin');
    await signIn(page, 'admin', { user, pw: 'Definitely-wrong-1!' });
    await expect(page.locator('body')).toContainText(/invalid|incorrect|wrong|failed/i);
    await expect(page).not.toHaveURL(/\/dashboard$/);
    expect(await page.evaluate(() => localStorage.getItem('edupye_admin_token'))).toBeNull();
  });

  test('a locked account is refused', async ({ page }) => {
    await signIn(page, 'admin', { user: process.env.QA_LOCKED_USER!, pw: process.env.QA_LOCKED_PW! });
    await expect(page.locator('body')).toContainText(/locked|disabled|not active|inactive/i);
    await expect(page).not.toHaveURL(/\/dashboard$/);
  });

  test('an invalid or expired session returns to the sign-in page', async ({ page }) => {
    await signIn(page, 'admin');
    await expectSignedIn(page);
    // Replace the token with a forged one: the server rejects it (401) and the app clears the session.
    await page.evaluate(() => localStorage.setItem('edupye_admin_token', 'eyJhbGciOiJIUzI1NiJ9.eyJleHAiOjF9.forged'));
    await page.goto('/academy/payments');
    await expect(page.locator('input[type="password"]')).toBeVisible({ timeout: 20_000 });
    expect(await page.evaluate(() => localStorage.getItem('edupye_admin_token'))).toBeNull();
  });
});

test.describe('AUI-002 module the role may not use', () => {
  const adminOnly = [
    { ui: '/academy/courses', api: '/api/admin/courses' },
    { ui: '/academy/institutions', api: '/api/admin/institutions' },
    { ui: '/academy/audit-log', api: '/api/admin/audit-logs' },
    { ui: '/academy/payment-settings', api: '/api/admin/payment-settings/status' },
  ];
  test('Tuition Ops: admin-only screens are hidden, refused in the UI, and the API answers 403', async ({ page }) => {
    await signIn(page, 'ops');
    await expectSignedIn(page);
    await page.goto('/academy/dashboard');
    for (const label of ['All Courses', 'Institutions', 'Audit Log', 'Payment Settings']) {
      await expect(page.getByText(label, { exact: true })).toHaveCount(0);
    }
    const ops = await apiAs('ops');
    for (const { ui, api } of adminOnly) {
      await page.goto(ui);
      await expect(page.locator('body')).toContainText('Not available for your role');
      expect((await ops.get(api)).status(), api).toBe(403);
    }
    await ops.dispose();
  });

  test('Staff cannot use the Academy API at all', async () => {
    const staff = await apiAs('staff');
    for (const path of ['/api/admin/tuition/payments', '/api/admin/tuition/students', '/api/admin/audit-logs']) {
      expect((await staff.get(path)).status(), path).toBe(403);
    }
    await staff.dispose();
  });
});

test.describe('AUI-013 protecting admin accounts', () => {
  test('Tuition Ops and Admin cannot remove or lock an Admin or the Super Admin', async () => {
    const { c } = await db();
    const superAdmin = await c('users').findOne({ username: credsFor('super').user });
    const admin = await c('users').findOne({ username: credsFor('admin').user });
    const ops = await apiAs('ops');
    const adm = await apiAs('admin');
    for (const target of [superAdmin, admin]) {
      const id = String(target!._id);
      expect((await ops.delete(`/api/users/${id}`)).status()).toBe(403);
      expect((await ops.patch(`/api/users/${id}/status`, { data: { status: 'Locked' } })).status()).toBe(403);
      expect((await ops.patch(`/api/admin/tuition/users/${id}/revoke`, { data: { reason: 'x' } })).status()).toBeGreaterThanOrEqual(400);
    }
    expect((await adm.delete(`/api/users/${superAdmin!._id}`)).status()).toBe(403);
    expect((await adm.patch(`/api/users/${superAdmin!._id}/status`, { data: { status: 'Locked' } })).status()).toBe(403);
    const still = await c('users').find({ _id: { $in: [superAdmin!._id, admin!._id] } }).toArray();
    expect(still.map((u: any) => u.status).sort()).toEqual(['Active', 'Active']);
    await ops.dispose();
    await adm.dispose();
  });

  test('tokens are role-checked by the server, not only the UI', async () => {
    const res = await fetch(`${API}/api/admin/institutions`, { headers: { Authorization: `Bearer ${await tokenFor('ops')}` } });
    expect(res.status).toBe(403);
  });
});

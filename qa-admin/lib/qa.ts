/**
 * Shared helpers for the admin QA suite. Everything targets the throwaway stack from global-setup.ts.
 */
import { expect, request as pwRequest, type APIRequestContext, type Page } from '@playwright/test';
import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const API = 'http://localhost:5000';
export const PNG_1X1 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

export type Role = 'super' | 'admin' | 'ops' | 'staff';
const ROLE = {
  super: { user: 'QA_SUPER_USER', pw: 'QA_SUPER_PW', page: '/super-admin/login', api: '/api/auth/super-admin/login' },
  admin: { user: 'QA_ADMIN_USER', pw: 'QA_ADMIN_PW', page: '/admin/login', api: '/api/auth/admin/login' },
  ops: { user: 'QA_OPS_USER', pw: 'QA_OPS_PW', page: '/tuition-admin/login', api: '/api/auth/tuition-admin/login' },
  staff: { user: 'QA_STAFF_USER', pw: 'QA_STAFF_PW', page: '/login', api: '/api/auth/staff/login' },
} as const;

export const credsFor = (role: Role) => {
  const user = process.env[ROLE[role].user];
  const pw = process.env[ROLE[role].pw];
  if (!user || !pw) throw new Error('QA credentials missing: run through the Playwright config (global setup).');
  return { user, pw };
};

/** Signs in through the real login form for that role. */
export async function signIn(page: Page, role: Role, override?: { user: string; pw: string }) {
  const { user, pw } = override || credsFor(role);
  await page.goto(ROLE[role].page);
  await page.waitForSelector('form');
  await page.locator('input[type="text"], input:not([type])').first().fill(user);
  await page.locator('input[type="password"]').fill(pw);
  await page.locator('button[type="submit"]').click();
}

export async function expectSignedIn(page: Page) {
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 20_000 });
}

const tokens = new Map<Role, string>();
/** Admin API token for a role, obtained through the real login endpoint. */
export async function tokenFor(role: Role): Promise<string> {
  const cached = tokens.get(role);
  if (cached) return cached;
  const { user, pw } = credsFor(role);
  const ctx = await pwRequest.newContext();
  const res = await ctx.post(`${API}${ROLE[role].api}`, { data: { username: user, password: pw } });
  const body = await res.json();
  await ctx.dispose();
  if (!res.ok() || !body.token) throw new Error(`Login as ${role} failed: HTTP ${res.status()} ${body.message || ''}`);
  tokens.set(role, body.token);
  return body.token;
}

/** API client with a bearer token (admin role, or a learner token). */
export async function apiAs(roleOrToken: Role | { token: string }): Promise<APIRequestContext> {
  const token = typeof roleOrToken === 'string' ? await tokenFor(roleOrToken) : roleOrToken.token;
  return pwRequest.newContext({ baseURL: API, extraHTTPHeaders: { Authorization: `Bearer ${token}` } });
}

let seq = 0;
/** Registers a learner through the public API and signs them in. */
export async function registerLearner(name = 'QA Learner') {
  const email = `learner.${Date.now()}.${++seq}@qa.test`;
  const pw = `Lr-${Date.now()}-x9!Q`;
  const ctx = await pwRequest.newContext({ baseURL: API });
  const reg = await ctx.post('/api/auth/register', { data: { email, password: pw, name, userType: 'student' } });
  expect([200, 201], `register: ${await reg.text()}`).toContain(reg.status());
  const login = await ctx.post('/api/auth/login', { data: { email, password: pw } });
  const body = await login.json();
  await ctx.dispose();
  const token = body.token || body.data?.token;
  if (!token) throw new Error(`Learner login failed: ${JSON.stringify(body).slice(0, 200)}`);
  const id = body.user?._id || body.user?.id || body.data?.user?._id;
  return { email, token, id: String(id) };
}

/** Direct database access to the in-memory QA database only (for seeding and verifying state). */
export async function db() {
  const uri = process.env.QA_MONGO_URI || '';
  if (!uri.startsWith('mongodb://127.0.0.1')) throw new Error('Refusing to touch a database that is not the local QA one.');
  const req = createRequire(path.resolve(__dirname, '../../../edupye-backend') + '/');
  const mongoose = req('mongoose');
  if (mongoose.connection.readyState !== 1) await mongoose.connect(uri);
  return { mongoose, c: (name: string) => mongoose.connection.db.collection(name), oid: (id?: string) => new mongoose.Types.ObjectId(id) };
}

/** Collects console errors and failed API calls for a page. */
export function watch(page: Page) {
  const consoleErrors: string[] = [];
  const failed: string[] = [];
  const apiCalls: Array<{ url: string; auth: boolean; status: number }> = [];
  page.on('console', (m) => {
    if (m.type() === 'error' && !(m.location().url || '').endsWith('/favicon.ico')) consoleErrors.push(m.text());
  });
  page.on('response', (r) => {
    if (!r.url().startsWith(API)) return;
    apiCalls.push({ url: r.url().slice(API.length), auth: Boolean(r.request().headers()['authorization']), status: r.status() });
    if (r.status() >= 500) failed.push(`${r.status()} ${r.request().method()} ${r.url().slice(API.length)}`);
  });
  return { consoleErrors, failed, apiCalls };
}

/** Seeds a published paid course owned by an approved provider. */
export async function seedPaidCourse(title = 'QA Paid Course', price = 1499) {
  const { c, oid } = await db();
  const now = new Date();
  const provider = (await c('users').insertOne({ email: `prov.${Date.now()}@qa.test`, name: 'QA Provider', userType: 'teacher', activeRole: 'teacher', roles: ['teacher'], providerApprovalStatus: 'approved', status: 'Active', adminRole: null, createdAt: now, updatedAt: now })).insertedId;
  const sectionId = oid();
  const lessonId = oid();
  const course = (await c('courses').insertOne({
    title, slug: `qa-${Date.now()}-${++seq}`, description: 'QA course', provider, providerName: 'QA Provider', level: 'Beginner', language: 'English', status: 'published',
    price, currency: 'INR', sections: [{ _id: sectionId, title: 'S1', order: 0, lessons: [{ _id: lessonId, title: 'Paid lesson', contentType: 'article', content: 'paid', order: 0, isPreviewFree: false }] }],
    totalLessons: 1, enrollmentCount: 0, publishedAt: now, createdAt: now, updatedAt: now,
  })).insertedId;
  return { courseId: String(course), lessonId: String(lessonId), providerId: String(provider) };
}

let utrSeq = 0;
/** A learner submits a manual payment through the real learner API (multipart, screenshot). */
export async function submitPayment(learnerToken: string, courseId: string, png: Buffer = PNG_1X1) {
  const ctx = await apiAs({ token: learnerToken });
  const utr = `QAUTR${Date.now()}${++utrSeq}`.slice(0, 30);
  const res = await ctx.post('/api/payments/manual/submissions', {
    multipart: { courseId, utr, paymentDate: new Date().toISOString().slice(0, 10), screenshot: { name: 'proof.png', mimeType: 'image/png', buffer: png } },
  });
  const body = await res.json();
  await ctx.dispose();
  expect(res.status(), JSON.stringify(body)).toBe(201);
  return { id: body.data._id as string, utr };
}

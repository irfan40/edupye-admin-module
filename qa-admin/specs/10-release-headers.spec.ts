/**
 * Release: with QA_BUILD=1 the suite runs against the production build served with the production headers.
 * Checks the headers are present; CSP violations surface as console errors in the other specs.
 */
import { test, expect } from '@playwright/test';

test('release: production security headers are served', async ({ page }) => {
  test.skip(process.env.QA_BUILD !== '1', 'Only meaningful against the production build (QA_BUILD=1).');
  const res = await page.goto('/admin/login');
  const h = res!.headers();
  expect(h['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(h['content-security-policy']).toContain("script-src 'self'");
  expect(h['content-security-policy']).toContain('connect-src \'self\' http://localhost:5000');
  expect(h['x-frame-options']).toBe('DENY');
  expect(h['x-content-type-options']).toBe('nosniff');
  expect(h['strict-transport-security']).toContain('max-age=');
  // Deep links load the app (single-page fallback).
  const deep = await page.goto('/academy/payments');
  expect(deep!.status()).toBe(200);
});

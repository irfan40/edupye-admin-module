/**
 * HTTP response headers for the admin app in production. `vite preview` serves them so the production build
 * can be tested with them (npm run test:qa with QA_BUILD=1). Configure the same values on the host
 * (for AWS: a CloudFront response headers policy). See docs/admin-audit/RELEASE_CHECKLIST.md.
 */
export function adminSecurityHeaders(apiUrl: string): Record<string, string> {
  let apiOrigin = '';
  try {
    apiOrigin = new URL(apiUrl).origin;
  } catch {
    apiOrigin = '';
  }
  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    // React style props and chart/PDF libraries set inline styles.
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    // Profile photos and course images can come from any https host; payment screenshots are blob: URLs.
    "img-src 'self' data: blob: https:",
    `connect-src 'self' ${apiOrigin}`.trim(),
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
  return {
    'Content-Security-Policy': csp,
    'X-Frame-Options': 'DENY',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  };
}

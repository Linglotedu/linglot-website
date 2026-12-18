/**
 * Security headers on every response. The Worker sets them on /api/* and /staff/*; static files
 * get the same list from public/_headers (tests/dist/headers.test.ts keeps the two identical).
 */
export const SECURITY_HEADERS: Record<string, string> = {
  'Content-Security-Policy':
    "default-src 'self'; img-src 'self' data:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; form-action 'self'",
  // No includeSubDomains: app.linglot.vn must stay free to come later (spec §12).
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

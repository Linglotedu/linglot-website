/**
 * Security headers on every response. The Worker sets them on /api/* and /staff/*; static files
 * get the same list from public/_headers (tests/dist/headers.test.ts keeps the two identical).
 */
// Cloudflare Web Analytics (spec §8.5) loads its script from static.cloudflareinsights.com and
// reports to cloudflareinsights.com; nothing else leaves the site.
export const SECURITY_HEADERS: Record<string, string> = {
  'Content-Security-Policy':
    "default-src 'self'; img-src 'self' data:; script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; connect-src 'self' https://cloudflareinsights.com; frame-ancestors 'none'; form-action 'self'; object-src 'none'; base-uri 'self'",
  // No includeSubDomains: app.linglot.vn must stay free to come later (spec §12).
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  // The site uses none of these, so no script on a page may ask for them (D-059).
  'Permissions-Policy': 'camera=(), geolocation=(), microphone=(), payment=(), usb=()',
  // Read by the tools that gather pages and pictures for AI training; search engines ignore both
  // words. Private paths send noindex instead (worker/index.ts, /admin/* in public/_headers).
  'X-Robots-Tag': 'noai, noimageai',
};

/**
 * The pages the Worker renders itself (/staff, the form shown again after an error) and its other
 * responses carry no script at all, so they get a stricter CSP than the static site: nothing may
 * run, only their own inline styles, own images and forms to this site.
 */
export const WORKER_CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'";

/**
 * The CMS at /admin/cms/ (Sveltia) runs code from this site only: scripts/copy-cms.mjs serves its
 * script, libraries and texts from here (D-060). It needs no inline code and no eval. From outside
 * it has GitHub's API and status page, the pictures it shows from GitHub, and its fonts, which it
 * takes from cdn.jsdelivr.net. The "Sign in with GitHub" popup opens this site's own /api/cms-auth
 * (D-055): a window opened by script is not limited by this CSP, so it needs no entry here.
 * public/_headers detaches the site CSP for /admin/* and sets this one instead;
 * tests/dist/headers.test.ts keeps them identical.
 */
export const CMS_HEADERS: Record<string, string> = {
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data: https://cdn.jsdelivr.net; img-src 'self' blob: data: https://avatars.githubusercontent.com https://raw.githubusercontent.com; media-src 'self' blob:; frame-src blob:; manifest-src 'self' blob:; worker-src 'self' blob:; connect-src 'self' blob: data: https://api.github.com https://www.githubstatus.com; frame-ancestors 'none'; form-action 'self'; base-uri 'self'",
  'X-Robots-Tag': 'noindex, nofollow',
};

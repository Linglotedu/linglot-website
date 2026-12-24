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
 * The CMS at /admin/cms/ (Sveltia, served from this site) talks to GitHub's API and, once it is
 * set up, to the Sveltia CMS Additions Worker (an *.workers.dev address, https and wss). Its
 * script needs no inline code and no eval. The script itself is the pinned copy served from this
 * site, but it loads its Vietnamese strings, its fonts and the library that turns Vietnamese names
 * into file names from unpkg.com and cdn.jsdelivr.net, as Sveltia's own recommended policy allows
 * (ruling R12). The "Sign in with GitHub" popup opens this site's own /api/cms-auth (D-055):
 * a window opened by script is not limited by this CSP, so it needs no entry here. public/_headers detaches the site CSP for /admin/* and
 * sets this one instead; tests/dist/headers.test.ts keeps them identical.
 */
export const CMS_HEADERS: Record<string, string> = {
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self' https://unpkg.com; style-src 'self' 'unsafe-inline'; font-src 'self' data: https://cdn.jsdelivr.net; img-src 'self' blob: data: https://avatars.githubusercontent.com https://raw.githubusercontent.com; media-src 'self' blob:; frame-src blob:; manifest-src 'self' blob:; worker-src 'self' blob:; connect-src 'self' blob: data: https://unpkg.com https://api.github.com https://www.githubstatus.com https://*.workers.dev wss://*.workers.dev; frame-ancestors 'none'; form-action 'self'; base-uri 'self'",
  'X-Robots-Tag': 'noindex, nofollow',
};

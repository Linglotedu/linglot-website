/**
 * The linglot-website Worker. Static Assets serve dist/ directly; only /api/*, /staff, /staff/*, and
 * /admin and /admin/ (a redirect to the CMS) run this code first (wrangler.jsonc run_worker_first),
 * and everything else that reaches it goes to
 * ASSETS. Every response it returns carries the security headers and no cookie, except the CMS
 * GitHub sign-in (/api/cms-auth/*, D-055), which sets its own short-lived state cookie and, on its
 * handshake page, its own nonce CSP. Static files get the same headers from public/_headers.
 */
import type { Env } from './env';
import { handleCmsAuth } from './cms-auth';
import { handleEvent } from './event';
import { handleLead } from './lead';
import { SECURITY_HEADERS, WORKER_CSP } from './headers';
import { runDaily } from './scheduled';
import { handleStaff } from './staff';

function secure(res: Response, privatePath: boolean, cmsAuth = false): Response {
  const out = new Response(res.body, res);
  const ownCsp = cmsAuth ? res.headers.get('Content-Security-Policy') : null;
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) out.headers.set(k, v);
  if (!cmsAuth) out.headers.delete('Set-Cookie');
  if (privatePath) {
    // Worker-made pages and answers run no script (static files keep the site CSP); only the CMS
    // sign-in handshake page runs its one inline script, allowed by a nonce.
    out.headers.set('Content-Security-Policy', ownCsp ?? WORKER_CSP);
    out.headers.set('Cache-Control', 'no-store');
    out.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }
  return out;
}

const text = (body: string, status: number, headers: Record<string, string> = {}) =>
  new Response(body, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', ...headers } });

function refererIsEnglish(request: Request, origin: string): boolean {
  try {
    const ref = new URL(request.headers.get('Referer') ?? '');
    return ref.origin === origin && (ref.pathname === '/en' || ref.pathname.startsWith('/en/'));
  } catch {
    return false;
  }
}

async function route(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const url = new URL(request.url);
  const { pathname } = url;
  const m = request.method;

  if (pathname === '/api/lead') {
    if (m === 'POST') return handleLead(request, env, ctx);
    // A refresh or a shared link of the form's target: send the parent to the form, in English
    // when they came from an English page (or ?lang=en).
    if (m === 'GET' || m === 'HEAD') {
      const en = url.searchParams.get('lang') === 'en' || refererIsEnglish(request, url.origin);
      return new Response(null, { status: 303, headers: { Location: en ? '/en/contact#dang-ky' : '/lien-he#dang-ky' } });
    }
    return text('Method not allowed', 405, { Allow: 'POST' });
  }
  if (pathname === '/api/event') {
    if (m === 'POST') return handleEvent(request, env);
    return text('Method not allowed', 405, { Allow: 'POST' });
  }
  // GitHub sign-in for the CMS (D-055).
  if (pathname.startsWith('/api/cms-auth/')) return handleCmsAuth(request, env);
  if (pathname.startsWith('/api/')) return text('Not found', 404);
  // The CMS lives at /admin/cms/; a typed or remembered /admin used to end on the 404 page (D-037).
  if (pathname === '/admin' || pathname === '/admin/') return new Response(null, { status: 301, headers: { Location: '/admin/cms/' } });
  // The staff lead list, behind Cloudflare Access; worker/staff.ts checks the Access token itself.
  if (pathname === '/staff' || pathname.startsWith('/staff/')) return handleStaff(request, env);
  return env.ASSETS.fetch(request);
}

export default {
  async fetch(request, env, ctx): Promise<Response> {
    const { pathname } = new URL(request.url);
    const privatePath =
      pathname.startsWith('/api/') || pathname === '/staff' || pathname.startsWith('/staff/') || pathname === '/admin' || pathname === '/admin/';
    let res: Response;
    try {
      res = await route(request, env, ctx);
    } catch (e) {
      console.error(`${request.method} ${pathname} failed:`, String(e));
      res = text('Server error', 500);
    }
    return secure(res, privatePath, pathname.startsWith('/api/cms-auth/'));
  },

  async scheduled(_controller, env, _ctx): Promise<void> {
    await runDaily(env);
  },
} satisfies ExportedHandler<Env>;

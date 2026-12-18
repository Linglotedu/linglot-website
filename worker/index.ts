/**
 * The linglot-website Worker. Static Assets serve dist/ directly; only /api/* and /staff/* run
 * this code first (wrangler.jsonc run_worker_first), and everything else that reaches it goes to
 * ASSETS. Every response it returns carries the security headers and no cookie; static files get
 * the same headers from public/_headers.
 */
import type { Env } from './env';
import { handleEvent } from './event';
import { handleLead } from './lead';
import { SECURITY_HEADERS } from './headers';
import { runDaily } from './scheduled';

function secure(res: Response, privatePath: boolean): Response {
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) out.headers.set(k, v);
  out.headers.delete('Set-Cookie');
  if (privatePath) {
    out.headers.set('Cache-Control', 'no-store');
    out.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }
  return out;
}

const text = (body: string, status: number, headers: Record<string, string> = {}) =>
  new Response(body, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', ...headers } });

async function route(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const { pathname } = new URL(request.url);
  const m = request.method;

  if (pathname === '/api/lead') {
    if (m === 'POST') return handleLead(request, env, ctx);
    // A refresh or a shared link of the form's target: send the parent to the form.
    if (m === 'GET' || m === 'HEAD') return new Response(null, { status: 303, headers: { Location: '/lien-he#dang-ky' } });
    return text('Method not allowed', 405, { Allow: 'POST' });
  }
  if (pathname === '/api/event') {
    if (m === 'POST') return handleEvent(request, env);
    return text('Method not allowed', 405, { Allow: 'POST' });
  }
  if (pathname.startsWith('/api/')) return text('Not found', 404);
  // The staff lead list comes with Cloudflare Access (Task 7). Closed until then.
  if (pathname === '/staff' || pathname.startsWith('/staff/')) return text('Not found', 404);
  return env.ASSETS.fetch(request);
}

export default {
  async fetch(request, env, ctx): Promise<Response> {
    const { pathname } = new URL(request.url);
    const privatePath = pathname.startsWith('/api/') || pathname === '/staff' || pathname.startsWith('/staff/');
    let res: Response;
    try {
      res = await route(request, env, ctx);
    } catch (e) {
      console.error(`${request.method} ${pathname} failed:`, String(e));
      res = text('Server error', 500);
    }
    return secure(res, privatePath);
  },

  async scheduled(_controller, env, _ctx): Promise<void> {
    await runDaily(env);
  },
} satisfies ExportedHandler<Env>;

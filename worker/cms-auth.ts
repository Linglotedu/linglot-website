/**
 * GitHub sign-in for the CMS at /admin/cms/ (D-055). Sveltia CMS opens a popup at
 * /api/cms-auth/auth?provider=github&site_id=…&scope=…; this sends it to GitHub's OAuth page, and
 * GitHub sends it back to /api/cms-auth/callback with a code. The callback swaps the code for a
 * token and hands it to the CMS window with the Decap/Sveltia postMessage handshake:
 *   popup  → opener  "authorizing:github"
 *   opener → popup   (any message, from https://linglot.vn)
 *   popup  → opener  "authorization:github:success:{"token":…,"provider":"github"}"  (or :error:)
 * Every message goes to https://linglot.vn only. The token and the code are never logged.
 *
 * The OAuth App "Linglot website editor" belongs to the Linglotedu organisation. Its Client ID is
 * GITHUB_CLIENT_ID in wrangler.jsonc; its secret is the Worker secret GITHUB_CLIENT_SECRET.
 */
import type { Env } from './env';

export const SITE_ORIGIN = 'https://linglot.vn';
export const CALLBACK_URL = `${SITE_ORIGIN}/api/cms-auth/callback`;
/**
 * The repository is public, so write access to public repositories is enough; the full `repo`
 * scope (every private repository of the user) is never asked for, whatever the CMS requests.
 * GitHub takes a space-delimited list.
 */
export const SCOPE = 'public_repo read:user';
export const STATE_COOKIE = '__Secure-cms-auth-state';
const COOKIE_ATTRS = 'Path=/api/cms-auth; HttpOnly; Secure; SameSite=Lax';

const text = (body: string, status: number, headers: Record<string, string> = {}) =>
  new Response(body, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', ...headers } });

function hex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function randomHex(n: number): string {
  return hex(crypto.getRandomValues(new Uint8Array(n)));
}

/** Compares two strings in time that depends only on their length. */
function sameString(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  if (x.length !== y.length || x.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i]! ^ y[i]!;
  return diff === 0;
}

function readCookie(request: Request, name: string): string | null {
  for (const part of (request.headers.get('Cookie') ?? '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}

function configured(env: Env): env is Env & { GITHUB_CLIENT_ID: string; GITHUB_CLIENT_SECRET: string } {
  return Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET);
}

function startSignIn(url: URL, env: Env): Response {
  if (url.searchParams.get('provider') !== 'github') return text('Only GitHub sign-in is available.', 400);
  const state = randomHex(32);
  const target = new URL('https://github.com/login/oauth/authorize');
  target.searchParams.set('client_id', env.GITHUB_CLIENT_ID);
  target.searchParams.set('redirect_uri', CALLBACK_URL);
  target.searchParams.set('scope', SCOPE);
  target.searchParams.set('state', state);
  return new Response(null, {
    status: 302,
    headers: { Location: target.toString(), 'Set-Cookie': `${STATE_COOKIE}=${state}; ${COOKIE_ATTRS}; Max-Age=600` },
  });
}

type Outcome = { ok: true; token: string } | { ok: false; message: string };

async function exchange(url: URL, request: Request, env: Env & { GITHUB_CLIENT_SECRET: string }): Promise<Outcome> {
  const expected = readCookie(request, STATE_COOKIE);
  const state = url.searchParams.get('state') ?? '';
  if (!expected || !sameString(state, expected)) {
    return { ok: false, message: 'The sign-in link expired or was not started here. Close this window and try again.' };
  }
  if (url.searchParams.get('error')) return { ok: false, message: 'GitHub sign-in was cancelled or refused.' };
  const code = url.searchParams.get('code');
  if (!code) return { ok: false, message: 'GitHub did not return a sign-in code.' };
  let res: Response;
  try {
    res = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'User-Agent': 'linglot-website' },
      body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code, redirect_uri: CALLBACK_URL }),
    });
  } catch {
    console.error('cms-auth: GitHub token request failed');
    return { ok: false, message: 'Could not reach GitHub. Try again in a moment.' };
  }
  const body = (await res.json().catch(() => null)) as { access_token?: unknown; error?: unknown } | null;
  if (!res.ok || !body || typeof body.access_token !== 'string' || !body.access_token) {
    // GitHub answers 200 with { error } for a bad or used code; only the error name is logged.
    console.error(`cms-auth: token exchange refused (HTTP ${res.status}, ${typeof body?.error === 'string' ? body.error : 'no token'})`);
    return { ok: false, message: 'GitHub refused the sign-in. Close this window and try again.' };
  }
  return { ok: true, token: body.access_token };
}

/** A JSON value safe inside an inline <script> (no "</script>", no line separators). */
function scriptJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

function handshakePage(outcome: Outcome): Response {
  const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))));
  const message = outcome.ok
    ? `authorization:github:success:${JSON.stringify({ token: outcome.token, provider: 'github' })}`
    : `authorization:github:error:${JSON.stringify({ message: outcome.message })}`;
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow"><title>Linglot CMS sign-in</title></head>
<body><p>${outcome.ok ? 'Signed in. This window closes by itself.' : 'Sign-in failed. Close this window and try again.'}</p>
<script nonce="${nonce}">
(function () {
  var origin = ${scriptJson(SITE_ORIGIN)};
  var message = ${scriptJson(message)};
  if (!window.opener) return;
  window.addEventListener('message', function (e) {
    if (e.origin !== origin) return;
    window.opener.postMessage(message, origin);
    window.close();
  });
  window.opener.postMessage('authorizing:github', origin);
})();
</script></body></html>`;
  return new Response(html, {
    status: outcome.ok ? 200 : 400,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': `default-src 'none'; script-src 'nonce-${nonce}'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`,
      'Set-Cookie': `${STATE_COOKIE}=; ${COOKIE_ATTRS}; Max-Age=0`,
    },
  });
}

/** GET /api/cms-auth/auth and /api/cms-auth/callback. */
export async function handleCmsAuth(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const step = url.pathname.slice('/api/cms-auth/'.length);
  if (step !== 'auth' && step !== 'callback') return text('Not found', 404);
  if (request.method !== 'GET') return text('Method not allowed', 405, { Allow: 'GET' });
  if (!configured(env)) return text('GitHub sign-in is not set up yet.', 503);
  if (step === 'auth') return startSignIn(url, env);
  return handshakePage(await exchange(url, request, env));
}

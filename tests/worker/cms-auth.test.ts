import { afterEach, describe, expect, it, vi } from 'vitest';
import { call, ORIGIN } from './helpers';
import { STATE_COOKIE } from '../../worker/cms-auth';

// Fake values, only for these tests.
const CONFIG = { GITHUB_CLIENT_ID: 'test-client-id', GITHUB_CLIENT_SECRET: 'test-client-secret' };

const get = (path: string, headers: Record<string, string> = {}, env: Record<string, string | undefined> = CONFIG) =>
  call(new Request(`${ORIGIN}${path}`, { headers }), env);

/** Starts a sign-in and returns the state GitHub would send back, with its cookie. */
async function begin() {
  const res = await get('/api/cms-auth/auth?provider=github&site_id=linglot.vn&scope=repo');
  const state = new URL(res.headers.get('location')!).searchParams.get('state')!;
  return { state, cookie: `${STATE_COOKIE}=${state}` };
}

function mockGitHub(body: unknown, status = 200) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input: RequestInfo | URL) => {
    const url = input instanceof Request ? input.url : String(input);
    if (url !== 'https://github.com/login/oauth/access_token') throw new Error(`unexpected fetch ${url}`);
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  });
}

afterEach(() => vi.restoreAllMocks());

describe('CMS GitHub sign-in: /api/cms-auth/auth', () => {
  it('sends the popup to GitHub with our client, callback, narrow scope and a fresh state in a cookie', async () => {
    const res = await get('/api/cms-auth/auth?provider=github&site_id=linglot.vn&scope=repo');
    expect(res.status).toBe(302);
    const loc = new URL(res.headers.get('location')!);
    expect(loc.origin + loc.pathname).toBe('https://github.com/login/oauth/authorize');
    expect(loc.searchParams.get('client_id')).toBe('test-client-id');
    expect(loc.searchParams.get('redirect_uri')).toBe('https://linglot.vn/api/cms-auth/callback');
    // Never the full `repo` scope, whatever the CMS asks for.
    expect(loc.searchParams.get('scope')).toBe('public_repo read:user');
    const state = loc.searchParams.get('state')!;
    expect(state).toMatch(/^[0-9a-f]{64}$/);
    const cookie = res.headers.get('set-cookie')!;
    expect(cookie).toContain(`${STATE_COOKIE}=${state}`);
    for (const attr of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/api/cms-auth', 'Max-Age=600']) expect(cookie).toContain(attr);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('x-robots-tag')).toContain('noindex');
    // A new state each time.
    expect((await begin()).state).not.toBe(state);
  });

  it('refuses another provider, other methods and unknown steps', async () => {
    expect((await get('/api/cms-auth/auth?provider=gitlab')).status).toBe(400);
    expect((await get('/api/cms-auth/auth')).status).toBe(400);
    expect((await call(new Request(`${ORIGIN}/api/cms-auth/auth?provider=github`, { method: 'POST' }), CONFIG)).status).toBe(405);
    expect((await get('/api/cms-auth/other')).status).toBe(404);
  });

  it('answers 503 while the OAuth App is not configured', async () => {
    for (const env of [{ GITHUB_CLIENT_ID: '', GITHUB_CLIENT_SECRET: 'x' }, { GITHUB_CLIENT_ID: 'x', GITHUB_CLIENT_SECRET: undefined }]) {
      const auth = await get('/api/cms-auth/auth?provider=github', {}, env);
      expect(auth.status).toBe(503);
      expect(auth.headers.get('content-type')).toContain('text/plain');
      expect(auth.headers.get('set-cookie')).toBeNull();
      expect((await get('/api/cms-auth/callback?code=c&state=s', {}, env)).status).toBe(503);
    }
    // The wrangler.jsonc vars alone (the Client ID, but no secret).
    expect((await call(new Request(`${ORIGIN}/api/cms-auth/auth?provider=github`))).status).toBe(503);
  });
});

describe('CMS GitHub sign-in: /api/cms-auth/callback', () => {
  it('rejects a missing or wrong state without calling GitHub, and still clears the cookie', async () => {
    const spy = mockGitHub({ access_token: 'gho_never' });
    const { state, cookie } = await begin();
    const cases: [string, Record<string, string>][] = [
      [`/api/cms-auth/callback?code=c&state=${state}`, {}], // no cookie
      ['/api/cms-auth/callback?code=c', { Cookie: cookie }], // no state
      [`/api/cms-auth/callback?code=c&state=${'0'.repeat(64)}`, { Cookie: cookie }], // wrong state
      [`/api/cms-auth/callback?code=c&state=${state}x`, { Cookie: cookie }], // longer state
    ];
    for (const [path, headers] of cases) {
      const res = await get(path, headers);
      expect(res.status, path).toBe(400);
      const html = await res.text();
      expect(html).toContain('authorization:github:error:');
      expect(html).not.toContain('gho_never');
      expect(res.headers.get('set-cookie')).toMatch(new RegExp(`${STATE_COOKIE}=;.*Max-Age=0`));
    }
    expect(spy).not.toHaveBeenCalled();
  });

  it('swaps the code for a token and hands it to https://linglot.vn only, under a nonce CSP', async () => {
    const spy = mockGitHub({ access_token: 'gho_test</script>token', token_type: 'bearer', scope: 'public_repo,read:user' });
    const { state, cookie } = await begin();
    const res = await get(`/api/cms-auth/callback?code=the-code&state=${state}`, { Cookie: cookie });
    expect(res.status).toBe(200);

    // The exchange: POST with our client, the secret, the code and the same redirect_uri, JSON back.
    expect(spy).toHaveBeenCalledTimes(1);
    const [, init] = spy.mock.calls[0]!;
    expect(init?.method).toBe('POST');
    expect(new Headers(init?.headers).get('accept')).toBe('application/json');
    expect(JSON.parse(String(init?.body))).toEqual({
      client_id: 'test-client-id',
      client_secret: 'test-client-secret',
      code: 'the-code',
      redirect_uri: 'https://linglot.vn/api/cms-auth/callback',
    });

    const html = await res.text();
    // The token is inside a script, so "</script>" in it must not end the script.
    expect(html).not.toContain('gho_test</script>');
    const script = html.match(/<script nonce="([^"]+)">([\s\S]*?)<\/script>/)!;
    expect(script).not.toBeNull();
    const [, nonce, body] = script;
    expect(body).toContain('var origin = "https://linglot.vn"');
    // Run the inline script in a fake popup and check what it posts, and to whom.
    const posted: [unknown, string][] = [];
    let listener: ((e: { origin: string; data: unknown }) => void) | undefined;
    let closed = false;
    const fakeWindow = {
      opener: { postMessage: (data: unknown, target: string) => posted.push([data, target]) },
      addEventListener: (_t: string, fn: typeof listener) => (listener = fn),
      close: () => (closed = true),
    };
    new Function('window', body!)(fakeWindow);
    expect(posted).toEqual([['authorizing:github', 'https://linglot.vn']]);
    listener!({ origin: 'https://evil.example', data: 'authorizing:github' });
    expect(posted).toHaveLength(1);
    expect(closed).toBe(false);
    listener!({ origin: 'https://linglot.vn', data: 'authorizing:github' });
    expect(posted[1]).toEqual([
      `authorization:github:success:${JSON.stringify({ token: 'gho_test</script>token', provider: 'github' })}`,
      'https://linglot.vn',
    ]);
    expect(closed).toBe(true);
    expect(body).not.toMatch(/postMessage\([^)]*'\*'/);

    const csp = res.headers.get('content-security-policy')!;
    expect(csp).toContain(`script-src 'nonce-${nonce}'`);
    expect(csp).toContain("default-src 'none'");
    expect(csp).not.toContain('unsafe-inline');
    expect(res.headers.get('content-type')).toContain('text/html');
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('x-robots-tag')).toContain('noindex');
    expect(res.headers.get('set-cookie')).toMatch(new RegExp(`${STATE_COOKIE}=;.*Max-Age=0`));
  });

  it('reports a refused code or a cancelled sign-in as an error, never logging the code or a token', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockGitHub({ error: 'bad_verification_code', error_description: 'The code passed is incorrect or expired.' });
    let { state, cookie } = await begin();
    let res = await get(`/api/cms-auth/callback?code=secret-code&state=${state}`, { Cookie: cookie });
    expect(res.status).toBe(400);
    expect(await res.text()).toContain('authorization:github:error:{\\"message\\":');
    expect(err.mock.calls.flat().join(' ')).not.toContain('secret-code');

    ({ state, cookie } = await begin());
    res = await get(`/api/cms-auth/callback?error=access_denied&state=${state}`, { Cookie: cookie });
    expect(res.status).toBe(400);
    expect(await res.text()).toContain('authorization:github:error:');
  });
});

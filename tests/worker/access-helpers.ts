import { vi } from 'vitest';
import { resetAccessCache } from '../../worker/access';

export const TEAM = 'https://test-team.cloudflareaccess.com';
export const AUD = 'test-aud-0123456789';
export const KID = 'test-kid-1';
/** Access settings the tests pass to the Worker instead of the real ones in wrangler.jsonc. */
export const accessEnv = { ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD };

const b64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const enc = (o: unknown) => b64url(new TextEncoder().encode(JSON.stringify(o)));

const ALG = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' } as const;
async function newPair() {
  return (await crypto.subtle.generateKey(
    { ...ALG, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) },
    true,
    ['sign', 'verify'],
  )) as CryptoKeyPair;
}

export const teamKey = await newPair();
/** A key Access never published: tokens signed with it must be refused. */
export const strangerKey = await newPair();

export async function certsBody(kid = KID, pair = teamKey) {
  const jwk = (await crypto.subtle.exportKey('jwk', pair.publicKey)) as JsonWebKey;
  return { keys: [{ kid, kty: 'RSA', alg: 'RS256', use: 'sig', n: jwk.n, e: jwk.e }], public_cert: { kid }, public_certs: [] };
}

export interface TokenOpts {
  email?: string | null;
  aud?: string | string[];
  iss?: string;
  exp?: number;
  nbf?: number;
  kid?: string;
  alg?: string;
  key?: CryptoKeyPair;
}

export async function token(o: TokenOpts = {}): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: o.alg ?? 'RS256', kid: o.kid ?? KID, typ: 'JWT' };
  const payload: Record<string, unknown> = {
    aud: o.aud ?? [AUD],
    iss: o.iss ?? TEAM,
    iat: now - 10,
    nbf: o.nbf ?? now - 10,
    exp: o.exp ?? now + 3600,
    sub: 'user-1',
    type: 'app',
  };
  if (o.email !== null) payload.email = o.email ?? 'Staff@Linglot.vn';
  const signingInput = `${enc(header)}.${enc(payload)}`;
  const sig = new Uint8Array(await crypto.subtle.sign(ALG, (o.key ?? teamKey).privateKey, new TextEncoder().encode(signingInput)));
  return `${signingInput}.${b64url(sig)}`;
}

/** Serves the team's certs at /cdn-cgi/access/certs and counts the requests. Restore with vi.restoreAllMocks(). */
export function mockCerts(body?: unknown, status = 200) {
  resetAccessCache();
  const calls: string[] = [];
  const spy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input: RequestInfo | URL) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    calls.push(url);
    if (url === `${TEAM}/cdn-cgi/access/certs`) {
      return new Response(JSON.stringify(body ?? (await certsBody())), { status, headers: { 'Content-Type': 'application/json' } });
    }
    return new Response('unexpected fetch', { status: 599 });
  });
  return { calls, spy };
}

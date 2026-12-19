/**
 * Cloudflare Access check for /staff/*. Access sits in front of linglot.vn/staff and signs every
 * request it lets through with a JWT in the `Cf-Access-Jwt-Assertion` header. The Worker does not
 * trust that Access is in front of it: it verifies the token itself (RS256 against the team's
 * published keys, this app's AUD tag, the team as issuer, expiry), so a request that reaches the
 * Worker some other way, or a token for another Access app, gets nothing. WebCrypto only, no JWT
 * library.
 */
import type { Env } from './env';

const CERTS_TTL_MS = 3600_000;
/** After an unknown key id, fetch the certs again at most this often (key rotation). */
const REFETCH_MIN_MS = 60_000;
/** Allowed clock difference for nbf/iat, in seconds. */
const LEEWAY_S = 60;
const ALG = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' } as const;

interface CertCache {
  team: string;
  fetchedAt: number;
  keys: Map<string, CryptoKey>;
}
let cache: CertCache | null = null;
/** One fetch at a time: requests arriving while the certs load wait for that same fetch. */
let inflight: { team: string; p: Promise<CertCache | null> } | null = null;
/** After a failed fetch, try again at most this often. */
const FAIL_BACKOFF_MS = 15_000;
let failed: { team: string; at: number } | null = null;

/** Tests only: forget the cached certs. */
export function resetAccessCache(): void {
  cache = null;
  inflight = null;
  failed = null;
}

function fetchCerts(team: string, now: number): Promise<CertCache | null> {
  if (failed && failed.team === team && now - failed.at < FAIL_BACKOFF_MS) return Promise.resolve(null);
  if (inflight?.team === team) return inflight.p;
  const p = loadCerts(team, now).finally(() => {
    if (inflight?.p === p) inflight = null;
  });
  inflight = { team, p };
  return p;
}

/** "linglot.cloudflareaccess.com", "https://linglot.cloudflareaccess.com/" -> "https://linglot.cloudflareaccess.com". */
export function teamOrigin(domain: string): string | null {
  const d = domain.trim();
  if (!d) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(d) ? d : `https://${d}`);
    return u.protocol === 'https:' ? u.origin : null;
  } catch {
    return null;
  }
}

function b64urlBytes(s: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]*$/.test(s)) return null;
  try {
    const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4));
    return Uint8Array.from(bin, (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

function b64urlJson(s: string): Record<string, unknown> | null {
  const bytes = b64urlBytes(s);
  if (!bytes) return null;
  try {
    const v: unknown = JSON.parse(new TextDecoder().decode(bytes));
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

async function loadCerts(team: string, now: number): Promise<CertCache | null> {
  try {
    const res = await fetch(`${team}/cdn-cgi/access/certs`, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const body = (await res.json()) as { keys?: Array<JsonWebKey & { kid?: string }> };
    const keys = new Map<string, CryptoKey>();
    for (const k of body.keys ?? []) {
      if (!k.kid || k.kty !== 'RSA' || !k.n || !k.e) continue;
      keys.set(k.kid, await crypto.subtle.importKey('jwk', { kty: 'RSA', n: k.n, e: k.e, alg: 'RS256', ext: true }, ALG, false, ['verify']));
    }
    if (keys.size === 0) throw new Error('no RSA keys');
    cache = { team, fetchedAt: now, keys };
    return cache;
  } catch (e) {
    console.error('access certs fetch failed:', String(e));
    failed = { team, at: now };
    return null;
  }
}

async function keyFor(team: string, kid: string, now: number): Promise<CryptoKey | null> {
  let c = cache && cache.team === team && now - cache.fetchedAt < CERTS_TTL_MS ? cache : null;
  if (!c) c = await fetchCerts(team, now);
  else if (!c.keys.has(kid) && now - c.fetchedAt >= REFETCH_MIN_MS) c = (await fetchCerts(team, now)) ?? c;
  return c?.keys.get(kid) ?? null;
}

/**
 * The signed-in staff member, or null when the request carries no valid Access token for this
 * app. Never throws. Closed (null) while ACCESS_TEAM_DOMAIN or ACCESS_AUD is empty.
 */
export async function verifyAccess(request: Request, env: Env): Promise<{ email: string } | null> {
  const team = teamOrigin(env.ACCESS_TEAM_DOMAIN ?? '');
  const aud = (env.ACCESS_AUD ?? '').trim();
  const jwt = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!team || !aud || !jwt) return null;

  const parts = jwt.split('.');
  if (parts.length !== 3) return null;
  const [h, p, s] = parts;
  const header = b64urlJson(h);
  const payload = b64urlJson(p);
  const sig = b64urlBytes(s);
  if (!header || !payload || !sig || sig.length === 0) return null;
  if (header.alg !== 'RS256' || typeof header.kid !== 'string') return null;

  const now = Date.now();
  const key = await keyFor(team, header.kid, now);
  if (!key) return null;
  let ok = false;
  try {
    ok = await crypto.subtle.verify(ALG, key, sig, new TextEncoder().encode(`${h}.${p}`));
  } catch {
    return null;
  }
  if (!ok) return null;

  const nowS = Math.floor(now / 1000);
  const auds = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!auds.includes(aud)) return null;
  if (payload.iss !== team) return null;
  if (typeof payload.exp !== 'number' || payload.exp <= nowS) return null;
  if (typeof payload.nbf === 'number' && payload.nbf > nowS + LEEWAY_S) return null;
  if (typeof payload.email !== 'string' || !payload.email.includes('@')) return null;
  return { email: payload.email.trim().toLowerCase() };
}

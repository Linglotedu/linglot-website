import { afterEach, describe, expect, it, vi } from 'vitest';
import { verifyAccess } from '../../worker/access';
import type { Env } from '../../worker/env';
import { AUD, accessEnv, certsBody, KID, mockCerts, strangerKey, TEAM, token } from './access-helpers';
import { env } from 'cloudflare:test';

const e = { ...env, ...accessEnv } as Env;
const req = (jwt?: string) =>
  new Request('https://linglot.vn/staff/leads', { headers: jwt ? { 'Cf-Access-Jwt-Assertion': jwt } : {} });

afterEach(() => vi.restoreAllMocks());

describe('verifyAccess', () => {
  it('accepts a token signed by the team key for this app and returns the email in lower case', async () => {
    mockCerts();
    expect(await verifyAccess(req(await token()), e)).toEqual({ email: 'staff@linglot.vn' });
  });

  it('refuses a request with no token', async () => {
    mockCerts();
    expect(await verifyAccess(req(), e)).toBeNull();
  });

  it('refuses a token for another Access app (wrong aud)', async () => {
    mockCerts();
    expect(await verifyAccess(req(await token({ aud: ['another-app'] })), e)).toBeNull();
  });

  it('accepts aud given as a plain string', async () => {
    mockCerts();
    expect(await verifyAccess(req(await token({ aud: AUD })), e)).toEqual({ email: 'staff@linglot.vn' });
  });

  it('refuses an expired token and one not valid yet', async () => {
    mockCerts();
    const now = Math.floor(Date.now() / 1000);
    expect(await verifyAccess(req(await token({ exp: now - 5 })), e)).toBeNull();
    expect(await verifyAccess(req(await token({ nbf: now + 600 })), e)).toBeNull();
  });

  it('refuses a token from another team (iss)', async () => {
    mockCerts();
    expect(await verifyAccess(req(await token({ iss: 'https://evil.cloudflareaccess.com' })), e)).toBeNull();
  });

  it('refuses a token signed by a key the team never published', async () => {
    mockCerts();
    expect(await verifyAccess(req(await token({ key: strangerKey })), e)).toBeNull();
  });

  it('refuses alg none and HS256 tokens', async () => {
    mockCerts();
    const good = await token();
    const [, payload, sig] = good.split('.');
    const hdr = (alg: string) => btoa(JSON.stringify({ alg, kid: KID })).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
    expect(await verifyAccess(req(`${hdr('none')}.${payload}.`), e)).toBeNull();
    expect(await verifyAccess(req(`${hdr('HS256')}.${payload}.${sig}`), e)).toBeNull();
  });

  it('refuses a tampered payload', async () => {
    mockCerts();
    const [h, , s] = (await token()).split('.');
    const [, p2] = (await token({ email: 'boss@linglot.vn' })).split('.');
    expect(await verifyAccess(req(`${h}.${p2}.${s}`), e)).toBeNull();
  });

  it('refuses a token without an email (a service token)', async () => {
    mockCerts();
    expect(await verifyAccess(req(await token({ email: null })), e)).toBeNull();
  });

  it('refuses garbage', async () => {
    mockCerts();
    for (const bad of ['x', 'a.b.c', '...', 'eyJ.eyJ.sig']) expect(await verifyAccess(req(bad), e)).toBeNull();
  });

  it('stays closed while ACCESS_AUD or ACCESS_TEAM_DOMAIN is empty, without fetching anything', async () => {
    const { calls } = mockCerts();
    const jwt = await token();
    expect(await verifyAccess(req(jwt), { ...e, ACCESS_AUD: '' })).toBeNull();
    expect(await verifyAccess(req(jwt), { ...e, ACCESS_TEAM_DOMAIN: '' })).toBeNull();
    expect(calls).toHaveLength(0);
  });

  it('accepts the team domain without the scheme or with a trailing slash', async () => {
    mockCerts();
    const jwt = await token();
    expect(await verifyAccess(req(jwt), { ...e, ACCESS_TEAM_DOMAIN: 'test-team.cloudflareaccess.com' })).not.toBeNull();
    expect(await verifyAccess(req(jwt), { ...e, ACCESS_TEAM_DOMAIN: `${TEAM}/` })).not.toBeNull();
  });

  it('caches the certs instead of fetching them on every request', async () => {
    const { calls } = mockCerts();
    for (let i = 0; i < 3; i++) expect(await verifyAccess(req(await token()), e)).not.toBeNull();
    expect(calls).toHaveLength(1);
  });

  it('fetches the certs again after an hour', async () => {
    const { calls } = mockCerts();
    const jwt = await token();
    await verifyAccess(req(jwt), e);
    const later = Date.now() + 3601_000;
    vi.spyOn(Date, 'now').mockReturnValue(later);
    await verifyAccess(req(await token({ exp: Math.floor(later / 1000) + 600, nbf: Math.floor(later / 1000) - 5 })), e);
    expect(calls).toHaveLength(2);
  });

  it('picks up a rotated key: an unknown kid fetches the certs again', async () => {
    const { spy } = mockCerts();
    expect(await verifyAccess(req(await token()), e)).not.toBeNull();
    // Access rotates its key: the certs endpoint now serves a new kid signed by the stranger pair.
    const rotated = await certsBody('kid-2', strangerKey);
    spy.mockImplementation(async () => new Response(JSON.stringify(rotated)));
    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 120_000);
    expect(await verifyAccess(req(await token({ kid: 'kid-2', key: strangerKey })), e)).not.toBeNull();
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it('fetches again for an unknown kid at most once a minute (no forced refetch flood)', async () => {
    const { calls } = mockCerts();
    const t0 = Date.now();
    expect(await verifyAccess(req(await token()), e)).not.toBeNull();
    vi.spyOn(Date, 'now').mockReturnValue(t0 + 30_000);
    for (let i = 0; i < 5; i++) expect(await verifyAccess(req(await token({ kid: 'bogus' })), e)).toBeNull();
    expect(calls).toHaveLength(1);
    vi.spyOn(Date, 'now').mockReturnValue(t0 + 61_000);
    for (let i = 0; i < 3; i++) await verifyAccess(req(await token({ kid: 'bogus' })), e);
    expect(calls).toHaveLength(2);
  });

  it('shares one certs fetch between simultaneous requests, and backs off after a failure', async () => {
    const { calls } = mockCerts();
    const jwt = await token();
    const results = await Promise.all([1, 2, 3, 4].map(() => verifyAccess(req(jwt), e)));
    expect(results.every((r) => r?.email === 'staff@linglot.vn')).toBe(true);
    expect(calls).toHaveLength(1);

    const failing = mockCerts({ error: 'down' }, 500);
    for (let i = 0; i < 4; i++) expect(await verifyAccess(req(jwt), e)).toBeNull();
    expect(failing.calls).toHaveLength(1);

    // The backoff ends: once the endpoint is back, the next request after 15 s fetches and signs in.
    const t0 = Date.now();
    const back = await certsBody();
    const before = failing.spy.mock.calls.length;
    failing.spy.mockImplementation(async () => new Response(JSON.stringify(back)));
    vi.spyOn(Date, 'now').mockReturnValue(t0 + 16_000);
    expect(await verifyAccess(req(await token()), e)).toEqual({ email: 'staff@linglot.vn' });
    expect(failing.spy.mock.calls.length - before).toBe(1);
  });

  it('refuses everything (no exception) when the certs endpoint fails', async () => {
    mockCerts({ error: 'down' }, 500);
    expect(await verifyAccess(req(await token()), e)).toBeNull();
  });
});

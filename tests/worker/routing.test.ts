import { describe, expect, it } from 'vitest';
import { call, noJsForm, ORIGIN, postLead } from './helpers';

const fakeAssets = { fetch: async () => new Response('<!doctype html><title>x</title>', { headers: { 'Content-Type': 'text/html' } }) } as unknown as Fetcher;

function expectSecurityHeaders(res: Response) {
  expect(res.headers.get('content-security-policy')).toBe(
    "default-src 'self'; img-src 'self' data:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; form-action 'self'",
  );
  expect(res.headers.get('strict-transport-security')).toBe('max-age=31536000');
  expect(res.headers.get('x-content-type-options')).toBe('nosniff');
  expect(res.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
  expect(res.headers.get('set-cookie')).toBeNull();
}

describe('routing and headers', () => {
  it('serves static pages through ASSETS with the security headers', async () => {
    const res = await call(new Request(`${ORIGIN}/toan`), { ASSETS: fakeAssets });
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('<title>x</title>');
    expectSecurityHeaders(res);
  });

  it('adds the security headers to API responses, redirects and error pages', async () => {
    expectSecurityHeaders(await postLead(noJsForm()));
    expectSecurityHeaders(await postLead(noJsForm({ phone: '' })));
  });

  it('API responses are never cached', async () => {
    expect((await postLead(noJsForm())).headers.get('cache-control')).toBe('no-store');
  });

  it('sends a GET of /api/lead (refresh, shared link) to the contact form', async () => {
    const res = await call(new Request(`${ORIGIN}/api/lead`));
    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe('/lien-he#dang-ky');
  });

  it('answers 404 for unknown API paths and keeps /staff closed for now', async () => {
    expect((await call(new Request(`${ORIGIN}/api/nope`, { method: 'POST' }))).status).toBe(404);
    const staff = await call(new Request(`${ORIGIN}/staff/leads`));
    expect(staff.status).toBe(404);
    expect(staff.headers.get('x-robots-tag')).toContain('noindex');
  });

  it('refuses a lead body over 32 KB', async () => {
    const res = await postLead(noJsForm({ note: 'x'.repeat(40_000) }));
    expect(res.status).toBe(413);
  });
});

import { describe, expect, it } from 'vitest';
import { call, noJsForm, ORIGIN, postLead } from './helpers';
import { WORKER_CSP } from '../../worker/headers';

const fakeAssets = { fetch: async () => new Response('<!doctype html><title>x</title>', { headers: { 'Content-Type': 'text/html' } }) } as unknown as Fetcher;

const SITE_CSP =
  "default-src 'self'; img-src 'self' data:; script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; connect-src 'self' https://cloudflareinsights.com; frame-ancestors 'none'; form-action 'self'; object-src 'none'; base-uri 'self'";

function expectSecurityHeaders(res: Response, csp = WORKER_CSP) {
  expect(res.headers.get('content-security-policy')).toBe(csp);
  expect(res.headers.get('strict-transport-security')).toBe('max-age=31536000');
  expect(res.headers.get('x-content-type-options')).toBe('nosniff');
  expect(res.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
  expect(res.headers.get('permissions-policy')).toContain('camera=()');
  expect(res.headers.get('set-cookie')).toBeNull();
}

describe('routing and headers', () => {
  it('serves static pages through ASSETS with the security headers', async () => {
    const res = await call(new Request(`${ORIGIN}/toan`), { ASSETS: fakeAssets });
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('<title>x</title>');
    expectSecurityHeaders(res, SITE_CSP);
  });

  it('adds the security headers to API responses, redirects and error pages', async () => {
    expectSecurityHeaders(await postLead(noJsForm()));
    expectSecurityHeaders(await postLead(noJsForm({ phone: '' })));
  });

  it('lets nothing run on the pages the Worker renders (error page, staff)', async () => {
    const err = await postLead(noJsForm({ phone: '' }));
    expect(err.headers.get('content-security-policy')).toBe(WORKER_CSP);
    expect(await err.text()).not.toContain('<script');
    expect(WORKER_CSP).toMatch(/default-src 'none'/);
    expect(WORKER_CSP).not.toMatch(/script-src/);
  });

  it('API responses are never cached', async () => {
    expect((await postLead(noJsForm())).headers.get('cache-control')).toBe('no-store');
  });

  it('sends a GET of /api/lead (refresh, shared link) to the contact form', async () => {
    const res = await call(new Request(`${ORIGIN}/api/lead`));
    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe('/lien-he#dang-ky');
  });

  it('answers 404 for unknown API paths and 403 on /staff without Cloudflare Access', async () => {
    expect((await call(new Request(`${ORIGIN}/api/nope`, { method: 'POST' }))).status).toBe(404);
    const staff = await call(new Request(`${ORIGIN}/staff/leads`));
    expect(staff.status).toBe(403);
    expect(staff.headers.get('x-robots-tag')).toContain('noindex');
    expectSecurityHeaders(staff);
  });

  it('sends /admin and /admin/ to the CMS at /admin/cms/, not indexed (D-037)', async () => {
    for (const path of ['/admin', '/admin/']) {
      const res = await call(new Request(`${ORIGIN}${path}`), { ASSETS: fakeAssets });
      expect(res.status, path).toBe(301);
      expect(res.headers.get('location'), path).toBe('/admin/cms/');
      expect(res.headers.get('x-robots-tag'), path).toContain('noindex');
      expectSecurityHeaders(res);
    }
    // The CMS itself and its files stay static assets.
    expect((await call(new Request(`${ORIGIN}/admin/cms/`), { ASSETS: fakeAssets })).status).toBe(200);
  });

  it('refuses a lead body over 32 KB', async () => {
    const res = await postLead(noJsForm({ note: 'x'.repeat(40_000) }));
    expect(res.status).toBe(413);
  });
  it('sends a GET of /api/lead from an English page, or with ?lang=en, to the English form', async () => {
    const a = await call(new Request(`${ORIGIN}/api/lead?lang=en`));
    expect(a.headers.get('location')).toBe('/en/contact#dang-ky');
    const b = await call(new Request(`${ORIGIN}/api/lead`, { headers: { Referer: `${ORIGIN}/en/maths` } }));
    expect(b.headers.get('location')).toBe('/en/contact#dang-ky');
    const c = await call(new Request(`${ORIGIN}/api/lead`, { headers: { Referer: 'https://evil.example/en/x' } }));
    expect(c.headers.get('location')).toBe('/lien-he#dang-ky');
  });

  it('stops reading a chunked body (no Content-Length) as soon as it passes the cap', async () => {
    let pulled = 0;
    const endless = (chunk: number) =>
      new ReadableStream<Uint8Array>({
        pull(c) {
          pulled += chunk;
          if (pulled > 10_000_000) c.close();
          else c.enqueue(new Uint8Array(chunk).fill(120));
        },
      });
    const lead = await call(
      new Request(`${ORIGIN}/api/lead`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: endless(4096) }),
    );
    expect(lead.status).toBe(413);
    expect(pulled).toBeLessThan(64 * 1024);
    pulled = 0;
    const ev = await call(new Request(`${ORIGIN}/api/event`, { method: 'POST', body: endless(512) }));
    expect(ev.status).toBe(413);
    expect(pulled).toBeLessThan(8 * 1024);
  });
});

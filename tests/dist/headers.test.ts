import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';
import { CMS_HEADERS, SECURITY_HEADERS } from '../../worker/headers';

/** dist/_headers as { path pattern: { header: value } }, with "! Name" detach lines kept as "!Name". */
function parseHeaders(text: string): Record<string, Record<string, string>> {
  const out: Record<string, Record<string, string>> = {};
  let current: Record<string, string> | null = null;
  for (const raw of text.split('\n')) {
    if (!raw.trim() || raw.trim().startsWith('#')) continue;
    if (!/^\s/.test(raw)) {
      current = out[raw.trim()] = {};
      continue;
    }
    const l = raw.trim();
    if (l.startsWith('!')) current![`!${l.slice(1).trim()}`] = '';
    else {
      const i = l.indexOf(':');
      current![l.slice(0, i).trim()] = l.slice(i + 1).trim();
    }
  }
  return out;
}

describe('dist/_headers', () => {
  const text = readFileSync('dist/_headers', 'utf8');
  const rules = parseHeaders(text);

  it('applies exactly the Worker security headers to every static path', () => {
    expect(Object.keys(rules)[0]).toBe('/*');
    expect(rules['/*']).toEqual(SECURITY_HEADERS);
  });

  it('turns off device features the site never uses, and asks image collectors to leave it out (D-059)', () => {
    const h = rules['/*'];
    for (const f of ['camera', 'geolocation', 'microphone', 'payment', 'usb']) expect(h['Permissions-Policy']).toContain(`${f}=()`);
    // Read by the tools that gather pictures for AI training; search engines ignore both words.
    expect(h['X-Robots-Tag']).toBe('noai, noimageai');
    // No plug-ins, and no <base> tag that would point the page's links at another site.
    expect(h['Content-Security-Policy']).toMatch(/; object-src 'none'; base-uri 'self'$/);
  });

  it('gives the CMS its own CSP: the site CSP is detached and replaced, nothing else changes', () => {
    expect(rules['/admin/*']).toEqual({ '!Content-Security-Policy': '', ...CMS_HEADERS });
    const csp = CMS_HEADERS['Content-Security-Policy'];
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain('https://api.github.com');
    expect(csp).not.toMatch(/unsafe-eval|unsafe-inline[^;]*;[^;]*script|script-src[^;]*unsafe-inline/);
    // Only Sveltia's own CDNs, for its locale, fonts and transliteration (R12); the script is ours.
    expect(csp).toMatch(/script-src 'self' https:\/\/unpkg\.com;/);
    expect(CMS_HEADERS['X-Robots-Tag']).toContain('noindex');
  });

  it('narrows the CMS CSP to the Additions address as soon as config.yml names it', () => {
    // Parsed, so a commented line never counts and a quoted value does.
    const url: string | undefined = parse(readFileSync('public/admin/cms/config.yml', 'utf8')).backend?.base_url;
    const csp = CMS_HEADERS['Content-Security-Policy'];
    // No base_url, or this site's own GitHub sign-in (D-055): the popup is same-origin and needs no
    // CSP entry, so the Additions wildcard stays until an Additions address replaces it.
    if (!url || new URL(url).origin === 'https://linglot.vn') {
      expect(csp).toContain('https://*.workers.dev');
      return;
    }
    const host = new URL(url).host;
    expect(csp).toContain(`https://${host}`);
    expect(csp).toContain(`wss://${host}`);
    expect(csp).not.toContain('*.workers.dev');
  });

  it('lets browsers keep the hashed build files for a year, and lets none of them run script', () => {
    // A file opened on its own address (an image, say) runs under no script at all (SEC2-1): the CSP
    // of a stylesheet, font or image response does not affect the page that embeds it.
    expect(rules['/_astro/*']).toEqual({
      'Cache-Control': 'public, max-age=31536000, immutable',
      '!Content-Security-Policy': '',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    });
    expect(Object.keys(rules).sort()).toEqual(['/*', '/_astro/*', '/admin/*']);
  });

  it('never sets HSTS includeSubDomains or a cookie', () => {
    expect(text).not.toMatch(/includeSubDomains|preload/i);
    expect(text).not.toMatch(/set-cookie/i);
  });
});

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
    const m = url ? [url, url] : null;
    const csp = CMS_HEADERS['Content-Security-Policy'];
    if (!m) {
      expect(csp).toContain('https://*.workers.dev');
      return;
    }
    const host = new URL(m[1]).host;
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

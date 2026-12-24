/**
 * Who may read the site by machine (D-059): search engines and link previews may, crawlers that
 * collect content for AI may not. public/robots.txt asks; the Cloudflare rule written in
 * docs/cloudflare-setup.md refuses. The two lists name the same crawlers.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const robots = readFileSync('public/robots.txt', 'utf8');
const setup = readFileSync('docs/cloudflare-setup.md', 'utf8');

/** Groups of robots.txt: the names they are for, and their rules (RFC 9309). */
const groups: Array<{ agents: string[]; rules: Array<{ allow: boolean; path: string }> }> = [];
for (const line of robots.split(/\r?\n/)) {
  const m = line.match(/^\s*(user-agent|allow|disallow)\s*:\s*(.*?)\s*$/i);
  if (!m) continue;
  if (/^user-agent$/i.test(m[1])) {
    if (!groups.length || groups.at(-1)!.rules.length) groups.push({ agents: [], rules: [] });
    groups.at(-1)!.agents.push(m[2].toLowerCase());
  } else groups.at(-1)!.rules.push({ allow: /^allow$/i.test(m[1]), path: m[2] });
}

/** Whether robots.txt lets a crawler read a path: its own groups if it has any, else "*"; the longest rule wins. */
function allowed(crawler: string, path: string): boolean {
  const name = crawler.toLowerCase();
  const own = groups.filter((g) => g.agents.some((a) => a !== '*' && name.startsWith(a)));
  const rules = (own.length ? own : groups.filter((g) => g.agents.includes('*'))).flatMap((g) => g.rules);
  const hit = rules.filter((r) => r.path && path.startsWith(r.path)).sort((a, b) => b.path.length - a.path.length || +b.allow - +a.allow)[0];
  return hit ? hit.allow : true;
}

const refused = groups.filter((g) => !g.agents.includes('*')).flatMap((g) => g.agents);
/** Names that exist only in robots.txt: the company's crawler reads them, no request carries them. */
const ROBOTS_ONLY = ['google-extended', 'applebot-extended', 'webzio-extended', '__usage_ai-training'];
/** The names in the Cloudflare rule, lower case. */
const rule = [...setup.matchAll(/http\.user_agent wildcard "\*([^"*]+)\*"/g)].map((m) => m[1]);

/** Visitors the site needs: phones, in-app browsers, search engines, link previews, its own checks. */
const WELCOME = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36 Edg/142.0',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/490.0]',
  'Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36 Zalo android/12100710 ZaloTheme/light',
  'Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36 musical_ly_2023 BytedanceWebview/d8a21c6',
  'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 coc_coc_browser/130 Chrome/124 Mobile Safari/537.36',
  'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
  'Googlebot-Image/1.0',
  'Mozilla/5.0 (compatible; Google-InspectionTool/1.0;)',
  'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
  'Mozilla/5.0 (compatible; coccocbot-web/1.0; +http://help.coccoc.com/searchengine)',
  'DuckDuckBot/1.1; (+http://duckduckgo.com/duckduckbot.html)',
  'Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15 (Applebot/0.1; +http://www.apple.com/go/applebot)',
  'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
  'TelegramBot (like TwitterBot)',
  'WhatsApp/2.23.20.0',
  'curl/8.9.1',
];

describe('robots.txt', () => {
  it('asks the AI companies’ crawlers, AI search and AI assistants to stay out', () => {
    for (const name of [
      'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'Google-Extended',
      'GoogleOther', 'Google-CloudVertexBot', 'meta-externalagent', 'meta-webindexer', 'meta-externalfetcher', 'CCBot',
      'Bytespider', 'PerplexityBot', 'Perplexity-User', 'Applebot-Extended', 'Amazonbot', 'DeepSeekBot', 'img2dataset',
    ]) expect(allowed(name, '/'), name).toBe(false);
    expect(robots).toMatch(/^Content-Signal: search=yes, ai-input=no, ai-train=no$/m);
  });

  it('lets search engines and link previews read every page, but not the private paths', () => {
    for (const name of [
      'Googlebot', 'Googlebot-Image', 'Google-InspectionTool', 'bingbot', 'coccocbot-web', 'DuckDuckBot', 'Applebot',
      'YandexBot', 'facebookexternalhit', 'Facebot', 'Twitterbot', 'TelegramBot', 'WhatsApp', 'Zalo',
    ]) {
      for (const path of ['/', '/thanh-tich', '/en/maths']) expect(allowed(name, path), `${name} ${path}`).toBe(true);
      for (const path of ['/admin/cms/', '/staff/leads', '/api/lead']) expect(allowed(name, path), `${name} ${path}`).toBe(false);
    }
  });
});

describe('the Cloudflare rule in docs/cloudflare-setup.md', () => {
  it('refuses every crawler robots.txt names, and robots.txt names every one it refuses', () => {
    expect(rule.length).toBeGreaterThan(40);
    expect(new Set(rule).size).toBe(rule.length);
    const missing = refused.filter((a) => !ROBOTS_ONLY.includes(a) && !rule.some((r) => a.includes(r)));
    expect(missing, 'in robots.txt, not in the rule').toEqual([]);
    expect(rule.filter((r) => !refused.some((a) => a.includes(r))), 'in the rule, not in robots.txt').toEqual([]);
  });

  it('never matches a visitor, a search engine or a link preview', () => {
    for (const ua of WELCOME) expect(rule.filter((r) => ua.toLowerCase().includes(r)), ua).toEqual([]);
  });

  it('fits Cloudflare’s 4,000 characters, leaves robots.txt readable and leaves app.linglot.vn alone', () => {
    const expression = setup.match(/^\(http\.host in .*$/m)?.[0] ?? '';
    expect(expression.length).toBeGreaterThan(1000);
    expect(expression.length).toBeLessThanOrEqual(4000);
    expect(expression).toContain('http.request.uri.path ne "/robots.txt"');
    expect(expression).toContain('http.host in {"linglot.vn" "www.linglot.vn"}');
  });
});

import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BUDGET, checkDist, measurePage } from '../../scripts/check-budget';

function site(files: Record<string, string | Buffer>): string {
  const dir = mkdtempSync(join(tmpdir(), 'budget-'));
  for (const [name, body] of Object.entries(files)) {
    const p = join(dir, name);
    mkdirSync(join(p, '..'), { recursive: true });
    writeFileSync(p, body);
  }
  return dir;
}

/** Random bytes do not compress, so their size is their transfer size. */
const noise = (n: number) => Buffer.from(Array.from({ length: n }, () => Math.floor(Math.random() * 256)));
const js = (n: number) => `var a=${JSON.stringify(noise(n).toString('base64').slice(0, n))};`;

const page = (head: string, body = '') => `<!doctype html><html lang="vi"><head>${head}</head><body>${body}</body></html>`;

describe('measurePage', () => {
  it('counts the HTML, linked and inline CSS, scripts, preloaded fonts and the high-priority image', () => {
    const dir = site({
      'index.html': page(
        '<link rel="stylesheet" href="/_astro/a.css"><style>p{color:red}</style>' +
          '<link rel="preload" href="/_astro/f.woff2" as="font" type="font/woff2" crossorigin>' +
          '<script type="module" src="/_astro/m.js"></script>',
        '<img src="/_astro/hero.webp" fetchpriority="high" alt=""><img src="/_astro/other.webp" alt=""><script>var x=1</script>',
      ),
      '_astro/a.css': 'body{margin:0}',
      '_astro/f.woff2': noise(20_000),
      '_astro/m.js': 'console.log(1)',
      '_astro/hero.webp': noise(50_000),
      '_astro/other.webp': noise(90_000),
    });
    const m = measurePage(dir, 'index.html');
    expect(m.fonts).toBe(20_000);
    expect(m.hero).toBe(50_000);
    expect(m.jsRaw).toBe('console.log(1)'.length + 'var x=1'.length);
    expect(m.css).toBeGreaterThan(0);
    expect(m.total).toBe(m.html + m.css + m.js + m.fonts + m.hero);
    expect(m.problems).toEqual([]);
  });

  it('fails a page over 100 KB, a page with more than 30 KB of JavaScript, and a hero image over 120 KB', () => {
    const dir = site({
      'heavy.html': page('<link rel="preload" href="/f.woff2" as="font">'),
      'f.woff2': noise(BUDGET.total + 1),
      'script.html': page('', `<script>${js(BUDGET.js + 10)}</script>`),
      'hero.html': page('', '<img fetchpriority="high" src="/h.avif" srcset="/h.avif 800w, /h2.avif 1600w" alt="">'),
      'h.avif': noise(10_000),
      'h2.avif': noise(BUDGET.hero + 1),
    });
    expect(measurePage(dir, 'heavy.html').problems.join()).toMatch(/total/);
    expect(measurePage(dir, 'script.html').problems.join()).toMatch(/JavaScript/);
    expect(measurePage(dir, 'hero.html').problems.join()).toMatch(/hero/);
  });

  it('reports a referenced file that is missing from dist', () => {
    const dir = site({ 'x.html': page('<link rel="stylesheet" href="/_astro/gone.css">') });
    expect(measurePage(dir, 'x.html').problems.join()).toMatch(/missing/);
  });
});

describe('checkDist', () => {
  it('measures every HTML page except the CMS', () => {
    const dir = site({
      'index.html': page(''),
      'en.html': page(''),
      'tieng-anh/ielts.html': page(''),
      'admin/cms/index.html': page('', `<script>${js(BUDGET.js * 3)}</script>`),
    });
    const r = checkDist(dir);
    expect(r.map((x) => x.page).sort()).toEqual(['en.html', 'index.html', 'tieng-anh/ielts.html']);
    expect(r.every((x) => x.problems.length === 0)).toBe(true);
  });
});

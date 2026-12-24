/**
 * Page-weight budget over the built site (spec §14, plan Task 8). For every HTML page in dist/
 * (the CMS under /admin/ excepted) it adds up what a phone must load before the page is usable:
 *   - the HTML itself, with its inline CSS and scripts;
 *   - linked stylesheets and external scripts;
 *   - preloaded fonts;
 *   - the image marked fetchpriority="high" (the hero), if any.
 * HTML, CSS and JS count at their gzip size (what Cloudflare sends); fonts and images are already
 * compressed and count as they are. It fails when:
 *   - the total is over 100 KB (200 KB for the pages that grow with every result or question added in
 *     the editor: a save must never stop a deploy, D-060);
 *   - the page carries more than 30 KB of JavaScript (uncompressed, inline and external);
 *   - any candidate of the hero image (src and every srcset entry) is over 120 KB.
 * Prints one table row per page. Run after `npm run build` (npm run check:budget).
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const KB = 1024;
export const BUDGET = { total: 100 * KB, list: 200 * KB, js: 30 * KB, hero: 120 * KB };
/** The pages that list every result or every question. */
const LISTS = ['thanh-tich.html', 'en/results.html', 'hoi-dap.html'];

export interface PageWeight {
  page: string;
  html: number;
  css: number;
  js: number;
  jsRaw: number;
  fonts: number;
  hero: number;
  total: number;
  problems: string[];
}

const gz = (b: Buffer | string) => gzipSync(b, { level: 9 }).length;
const attr = (tag: string, name: string) => tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'))?.slice(2).find((x) => x !== undefined);
const tags = (html: string, name: string) => html.match(new RegExp(`<${name}\\b[^>]*>`, 'gi')) ?? [];
const srcsetUrls = (srcset: string | undefined) => (srcset ?? '').split(',').map((c) => c.trim().split(/\s+/)[0]).filter(Boolean);

export function measurePage(dist: string, page: string): PageWeight {
  const problems: string[] = [];
  const htmlText = readFileSync(join(dist, page), 'utf8');
  const file = (href: string | undefined): Buffer | null => {
    if (!href || /^(https?:)?\/\//i.test(href) || href.startsWith('data:')) return null;
    let path: string;
    try {
      path = decodeURI(href.split(/[?#]/)[0]);
    } catch {
      problems.push(`malformed ${href}`);
      return null;
    }
    const p = join(dist, path);
    if (!existsSync(p) || !statSync(p).isFile()) {
      problems.push(`missing ${href}`);
      return null;
    }
    return readFileSync(p);
  };

  const html = gz(htmlText);

  let css = 0;
  for (const t of tags(htmlText, 'link')) {
    if (!/\brel\s*=\s*["']?stylesheet/i.test(t)) continue;
    const b = file(attr(t, 'href'));
    if (b) css += gz(b);
  }

  let js = 0;
  let jsRaw = 0;
  for (const m of htmlText.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const [, attrs, body] = m;
    if (/type\s*=\s*["']?application\/(ld\+)?json/i.test(attrs)) continue;
    const src = attr(`<script ${attrs}>`, 'src');
    if (src) {
      const b = file(src);
      if (b) {
        js += gz(b);
        jsRaw += b.length;
      }
    } else jsRaw += Buffer.byteLength(body);
  }

  let fonts = 0;
  for (const t of tags(htmlText, 'link')) {
    if (!/\brel\s*=\s*["']?preload/i.test(t) || attr(t, 'as') !== 'font') continue;
    const b = file(attr(t, 'href'));
    if (b) fonts += b.length;
  }

  let hero = 0;
  const heroTag = tags(htmlText, 'img').find((t) => attr(t, 'fetchpriority') === 'high');
  if (heroTag) {
    const src = attr(heroTag, 'src');
    const main = file(src);
    if (main) hero = main.length;
    const candidates = [src, ...srcsetUrls(attr(heroTag, 'srcset'))];
    // Inside <picture>, the AVIF/WebP a phone actually downloads is in the <source> elements.
    const at = htmlText.indexOf(heroTag);
    const open = htmlText.lastIndexOf('<picture', at);
    if (open !== -1 && htmlText.lastIndexOf('</picture>', at) < open) {
      for (const t of tags(htmlText.slice(open, at), 'source')) candidates.push(...srcsetUrls(attr(t, 'srcset')));
    }
    for (const c of new Set(candidates.filter(Boolean) as string[])) {
      const b = c === src ? main : file(c);
      if (b && b.length > BUDGET.hero) problems.push(`hero image ${c} is ${kb(b.length)} (max ${kb(BUDGET.hero)})`);
    }
  }
  // A hero section with an image that is not marked fetchpriority="high" would count as 0 KB.
  // (The hero ends at its first closing tag of the same name; heroes have no nested sections.)
  for (const m of htmlText.matchAll(/<(section|div|header)\b[^>]*\sdata-hero\b[^>]*>/gi)) {
    const rest = htmlText.slice(m.index! + m[0].length);
    const end = rest.search(new RegExp(`</${m[1]}>`, 'i'));
    const img = tags(end === -1 ? rest : rest.slice(0, end), 'img')[0];
    if (img && attr(img, 'fetchpriority') !== 'high') problems.push('hero image without fetchpriority="high"');
  }

  const total = html + css + js + fonts + hero;
  const max = LISTS.includes(page) ? BUDGET.list : BUDGET.total;
  if (total > max) problems.push(`total ${kb(total)} (max ${kb(max)})`);
  if (jsRaw > BUDGET.js) problems.push(`JavaScript ${kb(jsRaw)} (max ${kb(BUDGET.js)})`);
  return { page, html, css, js, jsRaw, fonts, hero, total, problems };
}

function htmlFiles(dir: string, root = dir): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const rel = relative(root, p).split(sep).join('/');
    if (rel === 'admin') continue;
    if (statSync(p).isDirectory()) out.push(...htmlFiles(p, root));
    else if (name.endsWith('.html')) out.push(rel);
  }
  return out;
}

export function checkDist(dist: string): PageWeight[] {
  return htmlFiles(dist)
    .sort()
    .map((p) => measurePage(dist, p));
}

const kb = (n: number) => `${(n / KB).toFixed(1)} KB`;

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const dist = fileURLToPath(new URL('../dist', import.meta.url));
  if (!existsSync(join(dist, 'index.html'))) {
    console.error('dist/ is missing: run `npm run build` first.');
    process.exit(1);
  }
  const rows = checkDist(dist);
  const pad = (s: string, n: number) => s.padEnd(n);
  const w = Math.max(...rows.map((r) => r.page.length), 4);
  console.log(`${pad('page', w)}  ${['html', 'css', 'js', 'js raw', 'fonts', 'hero', 'total'].map((h) => h.padStart(9)).join('')}`);
  for (const r of rows) {
    const cells = [r.html, r.css, r.js, r.jsRaw, r.fonts, r.hero, r.total].map((n) => kb(n).padStart(9)).join('');
    console.log(`${pad(r.page, w)}  ${cells}${r.problems.length ? '  ✗ ' + r.problems.join('; ') : ''}`);
  }
  const bad = rows.filter((r) => r.problems.length);
  console.log(
    bad.length
      ? `\n${bad.length} page(s) over budget.`
      : `\nAll ${rows.length} pages within budget (total ≤ ${kb(BUDGET.total)}, JS ≤ ${kb(BUDGET.js)}, hero ≤ ${kb(BUDGET.hero)}).`,
  );
  process.exit(bad.length ? 1 : 0);
}

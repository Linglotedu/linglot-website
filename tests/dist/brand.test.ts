/**
 * The brand assets in the built site (Task 5b, docs/brand.md): the favicon set and web manifest,
 * one Open Graph card per page that is a real 1200×630 PNG, and the reversed (white) logo used
 * only on a Linglot Blue surface.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { routes, SITE_ORIGIN } from '../../src/i18n/routes';

const DIST = join(process.cwd(), 'dist');

function* walk(dir: string): Generator<string> {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) yield* walk(p);
    else yield p;
  }
}

/** Width and height from a PNG's IHDR chunk; throws if the bytes are not a PNG. */
export function pngSize(buf: Buffer): { width: number; height: number } {
  const sig = '89504e470d0a1a0a';
  if (buf.subarray(0, 8).toString('hex') !== sig || buf.subarray(12, 16).toString('ascii') !== 'IHDR')
    throw new Error('not a PNG');
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

/** The image sizes stored in an .ico file (0 in the directory means 256). */
function icoSizes(buf: Buffer): number[] {
  expect(buf.readUInt16LE(0)).toBe(0);
  expect(buf.readUInt16LE(2)).toBe(1);
  const n = buf.readUInt16LE(4);
  const sizes: number[] = [];
  for (let i = 0; i < n; i++) {
    const e = 6 + i * 16;
    const w = buf[e] || 256;
    const size = buf.readUInt32LE(e + 8);
    const offset = buf.readUInt32LE(e + 12);
    // Each image is stored as a PNG of the size the directory says.
    expect(pngSize(buf.subarray(offset, offset + size)).width).toBe(w);
    sizes.push(w);
  }
  return sizes.sort((a, b) => a - b);
}

let pages: Map<string, string>;
beforeAll(() => {
  if (!existsSync(join(DIST, 'index.html'))) throw new Error('dist/ is missing: run `npm run build` first');
  pages = new Map();
  // The CMS (dist/admin/) is a separate app, not a page of the site.
  for (const f of walk(DIST)) if (f.endsWith('.html') && !f.startsWith(join(DIST, 'admin'))) pages.set(f, readFileSync(f, 'utf8'));
});
const label = (f: string) => relative(DIST, f).replace(/\\/g, '/');
const meta = (html: string, prop: string) =>
  html.match(new RegExp(`<meta[^>]*(?:property|name)="${prop}"[^>]*content="([^"]*)"`))?.[1];

describe('favicon set and manifest', () => {
  it('ships favicon.svg with both brand colours', () => {
    const svg = readFileSync(join(DIST, 'favicon.svg'), 'utf8');
    expect(svg).toMatch(/^<svg[^>]*viewBox=/);
    expect(svg.toUpperCase()).toContain('#034090');
    expect(svg.toUpperCase()).toContain('#FBA82E');
  });

  it('ships favicon.ico with 16, 32 and 48 px images', () => {
    expect(icoSizes(readFileSync(join(DIST, 'favicon.ico')))).toEqual([16, 32, 48]);
  });

  it.each([
    ['apple-touch-icon.png', 180],
    ['icon-192.png', 192],
    ['icon-512.png', 512],
  ])('ships %s at %i×%i', (file, size) => {
    expect(pngSize(readFileSync(join(DIST, file)))).toEqual({ width: size, height: size });
  });

  it('ships site.webmanifest naming Linglot Academy in Linglot Blue, with icons that exist', () => {
    const m = JSON.parse(readFileSync(join(DIST, 'site.webmanifest'), 'utf8'));
    expect(m.name).toBe('Linglot Academy');
    expect(m.theme_color).toBe('#034090');
    expect(m.icons.length).toBeGreaterThanOrEqual(2);
    for (const icon of m.icons) {
      const buf = readFileSync(join(DIST, icon.src));
      const { width, height } = pngSize(buf);
      expect(`${width}x${height}`).toBe(icon.sizes);
    }
  });

  it('links the favicon set, manifest and theme colour on every page', () => {
    for (const [f, html] of pages) {
      expect(html, label(f)).toMatch(/<link[^>]*rel="icon"[^>]*href="\/favicon\.svg"/);
      expect(html, label(f)).toMatch(/<link[^>]*rel="icon"[^>]*href="\/favicon\.ico"/);
      expect(html, label(f)).toMatch(/<link[^>]*rel="apple-touch-icon"[^>]*href="\/apple-touch-icon\.png"/);
      expect(html, label(f)).toMatch(/<link[^>]*rel="manifest"[^>]*href="\/site\.webmanifest"/);
      expect(meta(html, 'theme-color'), label(f)).toBe('#034090');
    }
  });
});

describe('Open Graph cards', () => {
  it('points every page at a 1200×630 PNG that exists, with matching size tags', () => {
    for (const [f, html] of pages) {
      const url = meta(html, 'og:image');
      expect(url, label(f)).toBeTruthy();
      expect(url!.startsWith(SITE_ORIGIN + '/'), `${label(f)}: ${url}`).toBe(true);
      const file = join(DIST, new URL(url!).pathname);
      expect(existsSync(file), `${label(f)}: ${url}`).toBe(true);
      expect(file.endsWith('.png'), `${label(f)}: ${url}`).toBe(true);
      expect(pngSize(readFileSync(file)), label(f)).toEqual({ width: 1200, height: 630 });
      expect(meta(html, 'og:image:width'), label(f)).toBe('1200');
      expect(meta(html, 'og:image:height'), label(f)).toBe('630');
      expect(meta(html, 'og:image:alt'), label(f)).toBeTruthy();
    }
  });

  it('uses the language card on the home pages and the results card on the results pages', () => {
    const og = (path: string) => {
      const file = path === '/' ? 'index.html' : `${path.slice(1)}.html`;
      return meta(pages.get(join(DIST, file)) ?? '', 'og:image') ?? '';
    };
    expect(og(routes.home.vi)).toMatch(/\/og\/linglot-vi\.png$/);
    expect(og(routes.home.en!)).toMatch(/\/og\/linglot-en\.png$/);
    expect(og(routes.results.vi)).toMatch(/\/og\/results-vi\.png$/);
    expect(og(routes.results.en!)).toMatch(/\/og\/results-en\.png$/);
  });
});

describe('reversed logo', () => {
  it('appears only inside a Linglot Blue surface', () => {
    for (const [f, html] of pages) {
      const body = html.replace(/<head[\s\S]*?<\/head>/i, '');
      // Every white logo must sit after an opening data-surface="blue" element that is not yet closed:
      // the footer is the only place we use it, so check the white logo lies inside that footer.
      for (const m of body.matchAll(/data-tone="white"/g)) {
        const before = body.slice(0, m.index);
        const open = before.lastIndexOf('data-surface="blue"');
        expect(open, `${label(f)}: white logo outside a blue surface`).toBeGreaterThan(-1);
        const tag = before.slice(before.lastIndexOf('<', open)).match(/^<([a-z]+)/)?.[1];
        expect(before.slice(open).includes(`</${tag}>`), `${label(f)}: blue surface closed before the logo`).toBe(false);
      }
    }
  });

  it('paints data-surface="blue" in Linglot Blue in the built CSS', () => {
    const css = [...walk(join(DIST, '_astro'))].filter((f) => f.endsWith('.css')).map((f) => readFileSync(f, 'utf8')).join('\n');
    const inline = [...pages.values()].flatMap((h) => [...h.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1])).join('\n');
    expect(css + inline).toMatch(/\[data-surface=["']?blue["']?\][^{]*\{[^}]*background(?:-color)?:\s*(?:var\(--blue\)|#034090)/i);
  });

  it('is used by the footer on every page', () => {
    for (const [f, html] of pages) {
      const footer = html.match(/<footer[\s\S]*?<\/footer>/)?.[0] ?? '';
      expect(footer, label(f)).toMatch(/data-surface="blue"/);
      expect(footer, label(f)).toMatch(/data-tone="white"/);
    }
  });
});

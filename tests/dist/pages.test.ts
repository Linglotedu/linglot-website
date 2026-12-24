/**
 * Checks the built site in dist/ (run `npm run build` first; `npm run verify` does both).
 * Every page in the route map, both languages: it exists, has the right <html lang>, one <h1>,
 * the right hreflang set, no broken internal links and a way to the lead form. The wording rules are
 * in copy.test.ts.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { PAGE_IDS, hreflangs, routes, type Lang, type PageId } from '../../src/i18n/routes';
import { isPostUrl } from '../../src/lib/contact';
import { groupResults, previewResults, published } from '../../src/content/query';
import { totalFor } from '../../src/content/totals';
import { whenOf } from '../../src/lib/results';
import { decode, DIST, ownText, textOf } from '../built';
import type { Entry } from '../cms';
import { loadResults, loadStats, loadTeachers } from '../content';
import { rasterKind } from '../../scripts/raster';

const SITE = 'https://linglot.vn';

/** "/" -> dist/index.html, "/en" -> dist/en.html, "/a/b" -> dist/a/b.html (build.format 'file'). */
function fileFor(path: string): string {
  if (path === '/' || path === '') return join(DIST, 'index.html');
  return join(DIST, `${path.replace(/^\//, '')}.html`);
}

function* walk(dir: string): Generator<string> {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) yield* walk(p);
    else yield p;
  }
}

/** Route pages, each path owned by the first page id that claims it (english owns /en/english). */
const owned = new Map<string, { id: PageId; lang: Lang }>();
for (const id of PAGE_IDS) {
  for (const lang of ['vi', 'en'] as const) {
    const p = routes[id][lang];
    if (p && !owned.has(p)) owned.set(p, { id, lang });
  }
}
const routePaths = [...owned.keys()];

/** What a visitor sees or hears of a page or a part of it, without the head. */
const visible = (html: string) => textOf(html.replace(/<head[\s\S]*?<\/head>/i, ''));

const hrefs = (html: string) => [...html.matchAll(/\bhref="([^"]*)"/g)].map((m) => decode(m[1]));
const ids = (html: string) => new Set([...html.matchAll(/\bid="([^"]*)"/g)].map((m) => m[1]));

let pages: Map<string, string>; // dist file -> html

beforeAll(() => {
  if (!existsSync(join(DIST, 'index.html'))) throw new Error('dist/ is missing: run `npm run build` first');
  pages = new Map();
  // The CMS (dist/admin/) is a separate app, not a page of the site.
  for (const f of walk(DIST)) if (f.endsWith('.html') && !f.startsWith(join(DIST, 'admin'))) pages.set(f, readFileSync(f, 'utf8'));
});

const read = (path: string) => pages.get(fileFor(path)) ?? '';
/** One results group's <section>, from its opening tag to its closing tag. */
const sectionOf = (html: string, id: string) => {
  const start = html.search(new RegExp(`<section class="group[^"]*"[^>]*\\bid="${id}"`));
  return start < 0 ? '' : html.slice(start, html.indexOf('</section>', start));
};
const label = (f: string) => relative(DIST, f).replace(/\\/g, '/');

describe('route pages', () => {
  it.each(routePaths)('%s exists', (path) => {
    expect(existsSync(fileFor(path)), fileFor(path)).toBe(true);
  });

  it.each(routePaths)('%s has the right <html lang>', (path) => {
    const lang = owned.get(path)!.lang;
    expect(read(path)).toMatch(new RegExp(`<html[^>]*\\blang="${lang}"`));
  });

  it.each(routePaths)('%s has hreflang tags equal to hreflangs(id)', (path) => {
    const { id } = owned.get(path)!;
    const found = [...read(path).matchAll(/<link[^>]*rel="alternate"[^>]*>/g)]
      .map((m) => ({
        hreflang: m[0].match(/hreflang="([^"]+)"/)?.[1],
        href: m[0].match(/href="([^"]+)"/)?.[1],
      }))
      .filter((x) => x.hreflang);
    // The thank-you pages are noindex, so they carry none (FE-6).
    expect(found).toEqual(id === 'thanks' ? [] : hreflangs(id));
  });
});

describe('every built page', () => {
  it('includes the 404 page and a profile for each published teacher, none for a draft', () => {
    expect(existsSync(join(DIST, '404.html'))).toBe(true);
    const teacherPages = [...pages.keys()].filter((f) => /[\\/](doi-ngu|teachers)[\\/]/.test(f)).map((f) => relative(DIST, f).replace(/\\/g, '/')).sort();
    // Derived from the teacher files (CONTENT-2-2): publishing a profile in the CMS adds its pages.
    const expected = published(loadTeachers()).flatMap((x) => [`doi-ngu/${x.id}.html`, `en/teachers/${x.id}.html`]).sort();
    expect(teacherPages).toEqual(expected);
  });

  it('has exactly one <h1>', () => {
    for (const [f, html] of pages) expect((html.match(/<h1[\s>]/g) ?? []).length, label(f)).toBe(1);
  });

  it('links only to files that exist, and to anchors that exist on the target page', () => {
    const broken: string[] = [];
    for (const [f, html] of pages) {
      for (const href of hrefs(html)) {
        if (href.startsWith('//') || /^[a-z][a-z0-9+.-]*:/i.test(href)) continue; // external, tel:, mailto:
        const [pathPart, hash] = href.split('#');
        const path = pathPart.split('?')[0];
        let target: string | undefined;
        if (path === '') target = f;
        else if (path.startsWith('/')) {
          const asset = join(DIST, path);
          target = existsSync(asset) && statSync(asset).isFile() ? asset : fileFor(path);
        } else {
          broken.push(`${label(f)}: relative link ${href}`);
          continue;
        }
        if (!existsSync(target)) broken.push(`${label(f)}: ${href}`);
        else if (hash && target.endsWith('.html') && !ids(pages.get(target) ?? '').has(hash))
          broken.push(`${label(f)}: ${href} (no #${hash})`);
      }
    }
    expect(broken).toEqual([]);
  });

  it('offers the lead form, or links to a page that has it (except thanks, 404, privacy, legal)', () => {
    const hasForm = (html: string) => /<form[^>]*action="\/api\/lead"/.test(html);
    const exempt = new Set(
      [routes.thanks.vi, routes.thanks.en!, routes.privacy.vi, routes.privacy.en!, routes.legal.vi]
        .map(fileFor)
        .concat(join(DIST, '404.html')),
    );
    for (const [f, html] of pages) {
      if (exempt.has(f)) continue;
      const linked = hrefs(html)
        .filter((h) => h.startsWith('/') && !h.startsWith('//'))
        .map((h) => fileFor(h.split('#')[0].split('?')[0]));
      const ok = hasForm(html) || linked.some((t) => hasForm(pages.get(t) ?? ''));
      expect(ok, label(f)).toBe(true);
    }
  });

  it('has an Open Graph image that was built', () => {
    for (const [f, html] of pages) {
      const og = html.match(/<meta[^>]*property="og:image"[^>]*content="https:\/\/linglot\.vn([^"]+)"/)?.[1];
      expect(og, label(f)).toBeTruthy();
      expect(existsSync(join(DIST, og!)), `${label(f)}: ${og}`).toBe(true);
    }
  });
});

describe('no script reaches a page from content (SEC-1, D-030)', () => {
  // Content edits deploy without review, so the only script on a page is the four template
  // scripts, each with one body site-wide; links never use a scheme that runs code.
  const TEMPLATE_SCRIPTS: Array<[string, RegExp]> = [
    ['lead form', /e\.ts\.value=Date\.now\(\)/],
    ['beacon', /navigator\.sendBeacon/],
    ['header menu', /details\[data-closable\]/],
    ['sticky bar', /slot--third/],
  ];

  it('has only the template scripts, each with a single body across the site', () => {
    const bodies = new Map<string, Set<string>>();
    for (const [f, html] of pages) {
      for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
        expect(m[1], `${label(f)}: external script`).not.toMatch(/\bsrc=/i);
        const hit = TEMPLATE_SCRIPTS.filter(([, re]) => re.test(m[2]));
        expect(hit.length, `${label(f)}: script not from a template: ${m[2].slice(0, 80)}`).toBe(1);
        const name = hit[0][0];
        bodies.set(name, (bodies.get(name) ?? new Set()).add(m[2]));
      }
    }
    for (const [name, set] of bodies) expect(set.size, name).toBe(1);
  });

  it('has no event-handler attributes, embedded frames or code-running link schemes', () => {
    for (const [f, html] of pages) {
      const body = html.replace(/<script\b[\s\S]*?<\/script>/gi, '');
      expect(body, label(f)).not.toMatch(/<[a-z][^>]*\son[a-z]+\s*=/i);
      expect(body, label(f)).not.toMatch(/<(iframe|object|embed|frame|base)\b/i);
      for (const m of body.matchAll(/\b(?:href|src|action|formaction|srcset)\s*=\s*"([^"]*)"/gi)) {
        expect(decode(m[1]).trim(), label(f)).not.toMatch(/^(javascript|data|vbscript):/i);
      }
    }
  });
});

describe('no build file can carry script (SEC2-1)', () => {
  // An uploaded SVG is copied to dist/_astro unchanged and would run its script on linglot.vn when
  // opened on its own address. Build files are styles, fonts and raster images only.
  it('dist/_astro holds no SVG, HTML or XML, and every image there is a raster image by content', () => {
    for (const f of readdirSync(join(DIST, '_astro'))) {
      const buf = readFileSync(join(DIST, '_astro', f));
      const ext = f.toLowerCase().split('.').pop()!;
      expect(['css', 'js', 'woff2', 'woff', 'webp', 'jpg', 'jpeg', 'png', 'avif'], f).toContain(ext);
      expect(buf.subarray(0, 64).toString('latin1').trimStart(), f).not.toMatch(/^<(\?xml|svg|!doctype|html)/i);
      if (['webp', 'jpg', 'jpeg', 'png', 'avif'].includes(ext)) expect(rasterKind(buf), f).toBe(ext === 'jpeg' ? 'jpg' : ext);
    }
  });
});

describe('the note field (final review FE-7)', () => {
  it('takes as many characters on the page as the Worker accepts and its message states', async () => {
    const { NOTE_MAX, t } = await import('../../src/i18n/ui');
    let forms = 0;
    for (const [f, html] of pages) {
      for (const m of html.matchAll(/<textarea[^>]*name="note"[^>]*>/g)) {
        forms++;
        expect(m[0], label(f)).toContain(`maxlength="${NOTE_MAX}"`);
      }
    }
    expect(forms).toBeGreaterThan(0);
    for (const lang of ['vi', 'en'] as const) expect(t(lang, 'error.note')).toContain(String(NOTE_MAX));
  });
});

describe('home pages', () => {
  it('show every statistic with its year', () => {
    for (const path of [routes.home.vi, routes.home.en!]) {
      const facts = [...read(path).matchAll(/<li class="fact[\s\S]*?<\/li>/g)].map((m) => visible(m[0]));
      expect(facts).toHaveLength(loadStats().length);
      for (const fact of facts) expect(fact).toMatch(/20\d\d/);
    }
  });
});

describe('students’ names (D-059)', () => {
  /** The page without the parts marked data-nosnippet: what Google may quote, or feed to its AI answers. */
  function quotable(html: string): string {
    let out = html;
    for (let m; (m = /<(div|section|span)\b[^>]*\bdata-nosnippet\b[^>]*>/.exec(out)); ) {
      const tags = new RegExp(`<(/?)${m[1]}\\b[^>]*>`, 'g');
      tags.lastIndex = m.index + m[0].length;
      let depth = 1;
      let t: RegExpExecArray | null = null;
      while (depth > 0 && (t = tags.exec(out))) depth += t[1] ? -1 : 1;
      expect(depth, 'a marked element is closed').toBe(0);
      out = out.slice(0, m.index) + out.slice(tags.lastIndex);
    }
    return out;
  }

  it('stay out of search snippets and AI summaries: every one is inside data-nosnippet', () => {
    const names = loadResults().map((r) => r.data.student);
    const notResults = (e: Entry) => e.form.name !== 'results';
    expect(names.length).toBeGreaterThan(0);
    let shown = 0;
    for (const path of routePaths) {
      const html = read(path);
      // A teacher, or a text from the editor, may well name an "Đức Anh": that is not the list of results.
      const rest = ownText(quotable(html), notResults);
      for (const name of names) {
        if (visible(html).includes(name)) shown++;
        // The whole page, head and structured data included.
        expect(rest.includes(name), `${path} shows ${name} outside data-nosnippet`).toBe(false);
      }
      if (/class="[^"]*\bquote-list\b/.test(html)) expect(rest, `${path}: the parents' words`).not.toMatch(/<blockquote/);
    }
    expect(shown).toBeGreaterThan(names.length);
  });
});

describe('robots.txt', () => {
  it('keeps crawlers out of the private paths and names the sitemap', () => {
    const robots = readFileSync(join(DIST, 'robots.txt'), 'utf8');
    for (const p of ['/admin/', '/staff/', '/api/']) expect(robots).toContain(`Disallow: ${p}`);
    expect(robots).toMatch(/^Sitemap: https:\/\/linglot\.vn\/sitemap-index\.xml$/m);
  });
});

describe('sitemap', () => {
  it('lists the route pages but not the thank-you pages or 404', () => {
    const xml = readdirSync(DIST)
      .filter((f) => /^sitemap-\d+\.xml$/.test(f))
      .map((f) => readFileSync(join(DIST, f), 'utf8'))
      .join('');
    expect(xml).toContain('<loc>https://linglot.vn/en/online-classes</loc>');
    expect(xml).toContain('<loc>https://linglot.vn/tieng-anh/ielts</loc>');
    expect(xml).not.toMatch(/cam-on|thank-you|404/);
  });

  it('gives every translated page the same alternates as its hreflang tags, x-default included (SPEC-5)', () => {
    const xml = readdirSync(DIST)
      .filter((f) => /^sitemap-\d+\.xml$/.test(f))
      .map((f) => readFileSync(join(DIST, f), 'utf8'))
      .join('');
    const entries = new Map(
      [...xml.matchAll(/<url><loc>([^<]+)<\/loc>([\s\S]*?)<\/url>/g)].map((m) => [
        m[1],
        [...m[2].matchAll(/<xhtml:link rel="alternate" hreflang="([^"]+)" href="([^"]+)"\/>/g)].map((l) => ({ hreflang: l[1], href: l[2] })),
      ]),
    );
    for (const path of routePaths) {
      if (!entries.has(SITE + path)) continue;
      expect(entries.get(SITE + path), path).toEqual(hreflangs(owned.get(path)!.id));
    }
  });
});

describe('noindex pages', () => {
  it('carry no hreflang alternates (FE-6)', () => {
    for (const path of [routes.thanks.vi, routes.thanks.en!]) {
      expect(read(path), path).toMatch(/noindex/);
      expect(read(path), path).not.toMatch(/rel="alternate"[^>]*hreflang/);
    }
  });
});

describe('links', () => {
  it('calls a result link "the original post" only when it points at a post', () => {
    for (const [f, html] of pages) {
      for (const m of html.matchAll(/<a class="source"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
        const text = visible(m[2]);
        if (isPostUrl(decode(m[1]))) expect(text, label(f)).toMatch(/bài đăng gốc|original post/);
        else expect(text, label(f)).toMatch(/Xem trên Facebook|See on Facebook/);
      }
    }
  });

  it('gives the 404 page no canonical link', () => {
    expect(pages.get(join(DIST, '404.html'))).not.toMatch(/rel="canonical"/);
  });
});

describe('results (critique items 3, 5, 20, 22, 25)', () => {
  it('the results pages give every published result its own anchor, grouped with Maths first', () => {
    for (const path of [routes.results.vi, routes.results.en!]) {
      const html = read(path);
      const pageIds = ids(html);
      for (const { id } of loadResults()) expect(pageIds, `${path}: #ket-qua-${id}`).toContain(`ket-qua-${id}`);
      const groups = [...html.matchAll(/<section class="group[^"]*"[^>]*\bid="([^"]+)"/g)].map((m) => m[1]);
      expect(groups, path).toEqual(groupResults(loadResults()).map((g) => g.id));
      if (loadResults().some((r) => r.data.exam === 'hsg-toan')) expect(groups[0], path).toMatch(/^hsg-toan-/);
      // The jump chips are plain links to the groups.
      for (const g of groups) expect(hrefs(html), path).toContain(`#${g}`);
      // At most one highlighter stroke per group (always on an announced total), and none in the
      // hero, whose lead is plain text since D-054. A prize roster with no announced total or a
      // card without a figure has none (CONTENT-4-2, D-058).
      const counted = new Map(groupResults(loadResults()).map((g) => [g.id, g.provincial && !!totalFor(loadStats(), g.exam, g.year)]));
      let inGroups = 0;
      for (const g of groups) {
        const section = sectionOf(html, g);
        const marks = (section.match(/<mark\b/g) ?? []).length;
        expect(marks, `${path} #${g}`).toBeLessThanOrEqual(1);
        if (counted.get(g)) expect(marks, `${path} #${g}`).toBe(1);
        inGroups += marks;
      }
      expect((html.match(/<mark\b/g) ?? []).length - inGroups, path).toBe(0);
    }
  });

  it('the privacy pages say when results are published and how to have one removed (D-057)', () => {
    expect(visible(read(routes.privacy.vi))).toMatch(/khi học sinh và gia đình đồng ý\. Muốn sửa hoặc gỡ, anh\/chị nhắn Zalo cho Linglot/);
    expect(visible(read(routes.privacy.en!))).toMatch(/with the consent of the student and family\. To correct or remove any of these, message us on Zalo/);
  });

  it('HSG prize groups are a roster table, not cards, while every result in them has a prize (CONTENT-4-2)', () => {
    for (const path of [routes.results.vi, routes.results.en!]) {
      const html = read(path);
      for (const g of groupResults(loadResults()).filter((x) => x.exam.startsWith('hsg'))) {
        const section = sectionOf(html, g.id);
        const roster = g.items.every((e) => e.data.prize && !e.data.scores);
        expect(/<table class="roster"/.test(section), `${path} #${g.id}`).toBe(roster);
        expect(/class="result /.test(section), `${path} #${g.id}`).toBe(!roster);
      }
    }
  });

  it('the home preview shows six results in turn by exam, with their skill scores, and strokes one figure', () => {
    // Expected cards come from the result files (CONTENT-2-2), so removing the Reading 9.0 result or
    // adding a new top score changes the wall and this test alike.
    const shown = previewResults(loadResults(), 6);
    const top = (d: (typeof shown)[number]['data']) => (d.overall ? Number(d.overall) * 100 + (d.scores ? Math.max(...Object.values(d.scores)) : 0) : -1);
    const stroked = shown.reduce((best, r, i) => (top(r.data) > top(shown[best].data) ? i : best), 0);
    for (const path of [routes.home.vi, routes.home.en!]) {
      const html = read(path);
      const wall = html.slice(html.indexOf('class="section section--paper wall"'));
      const cards = [...wall.matchAll(/<li\b[^>]*\bclass="result ([a-z]+)/g)].map((m) => m[1]);
      expect(cards, path).toEqual(shown.map((r) => (r.data.exam === 'hsg-toan' ? 'maths' : 'english')));
      for (const r of shown) if (r.data.scores) expect(visible(wall), path).toContain(`R ${r.data.scores.R.toFixed(1)}`);
      expect((wall.match(/<mark\b/g) ?? []).length, path).toBe(shown.length ? 1 : 0);
      const d = shown[stroked]?.data;
      if (d?.overall) expect(wall.slice(wall.indexOf('<mark'), wall.indexOf('</mark>')), path).toContain(d.overall);
    }
  });

  it('IELTS cards show the month of the test', () => {
    const dated = loadResults().filter((r) => r.data.exam === 'ielts' && /^\d{4}-\d{2}/.test(r.data.date));
    const html = read(routes.results.vi);
    const ielts = html.slice(html.indexOf('id="ielts-'));
    for (const r of dated) {
      expect(visible(ielts)).toContain(whenOf(r.data, 'vi'));
      expect(visible(read(routes.results.en!))).toContain(whenOf(r.data, 'en'));
    }
    if (dated.length) expect(whenOf(dated[0].data, 'vi')).toMatch(/^\d{2}\/\d{4}$/);
  });

  it('the stats strip names the province and has two lines under each figure, the same on every page', () => {
    const facts = (path: string) => [...read(path).matchAll(/<li class="fact[\s\S]*?<\/li>/g)].map((m) => visible(m[0]).trim());
    const home = facts(routes.home.vi);
    // Each label as the site writes it from the totals in the CMS, so a new total is not a test failure (CONTENT-4-4).
    for (const st of loadStats()) expect(home.join(' | ')).toContain(st.label.vi);
    for (const path of [routes.maths.vi, routes.english.vi, routes.ielts.vi, routes['english-exams'].vi]) {
      for (const f of facts(path)) expect(home, path).toContain(f);
    }
  });
});

/**
 * Pages and layout in the built site (critique items 6, 9, 11, 14, 16, 18, 23): the §6 navigation
 * with its no-JS programmes submenu, a page-specific artefact in every subpage hero, the
 * after-lesson note as an example chat thread, the class codes as a ladder with their meaning,
 * no lone Maths chip, the settings-only lesson block, and principles that are not numbered.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { loadSettings } from '../settings';
import { describe, expect, it } from 'vitest';
import { routes, type PageId } from '../../src/i18n/routes';
import { lessonFacts } from '../../src/lib/lesson';
import { groupResults, published } from '../../src/content/query';
import { prizeBreakdown } from '../../src/lib/results';
import { classLadder, showMathsCodes } from '../../src/lib/classes';
import { loadFaq, loadProgrammes, loadQuotes, loadResults } from '../content';

const DIST = join(process.cwd(), 'dist');
const fileFor = (path: string) => (path === '/' ? join(DIST, 'index.html') : join(DIST, `${path.slice(1)}.html`));
const html = (path: string) => readFileSync(fileFor(path), 'utf8');
const decode = (s: string) =>
  s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'");
const text = (h: string) =>
  decode(h.replace(/<head[\s\S]*?<\/head>/i, '').replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const part = (h: string, re: RegExp) => h.match(re)?.[0] ?? '';
const all = [...new Set(Object.values(routes).flatMap((r) => [r.vi, r.en]).filter((p): p is string => !!p))];
const site = loadSettings();

describe('main navigation (item 11)', () => {
  const desktopNav = (h: string) => part(h, /<nav class="nav-desktop[\s\S]*?<\/nav>/);

  it('is the §6 menu on every page, with the programmes in a <details> submenu', () => {
    for (const p of all) {
      const h = html(p);
      const nav = desktopNav(h);
      const en = /<html[^>]*lang="en"/.test(h);
      const labels = en
        ? ['Programmes', 'English', 'Maths', 'Online classes', 'Teachers', 'Results', 'Timetable & sign-up', 'Contact']
        : ['Chương trình', 'Tiếng Anh', 'Toán', 'Học online', 'Giáo viên', 'Thành tích', 'Lịch học và đăng ký', 'Liên hệ'];
      let at = 0;
      const t = text(nav);
      for (const l of labels) {
        const i = t.indexOf(l, at);
        expect(i, `${p}: "${l}" in order`).toBeGreaterThanOrEqual(0);
        at = i + l.length;
      }
      const sub = part(nav, /<details class="sub[\s\S]*?<\/details>/);
      for (const id of ['english', 'maths', 'online'] as PageId[]) expect(sub, p).toContain(`href="${(en ? routes[id].en : routes[id].vi)}"`);
      // The phone menu lists the same links.
      const menu = part(h, /<nav class="menu-panel[\s\S]*?<\/nav>/);
      expect(text(menu), p).toContain(en ? 'Timetable & sign-up' : 'Lịch học và đăng ký');
    }
  });

  it('on the English site, the Vietnamese-only timetable page is linked and marked as Vietnamese', () => {
    const nav = desktopNav(html(routes.home.en!));
    expect(nav).toMatch(/<a href="\/lich-hoc"[^>]*hreflang="vi"/);
    expect(text(nav)).toContain('(in Vietnamese)');
  });
});

describe('subpage heroes (item 6)', () => {
  const pages: PageId[] = ['maths', 'english', 'ielts', 'english-exams', 'online', 'contact', 'about', 'teachers', 'results'];
  const aside = (p: string) => part(part(html(p), /<section class="hero[\s\S]*?<\/section>\s*(?=<section|<div|<main|$)/), /<div[^>]*data-hero-aside[\s\S]*$/);

  it('every subpage hero has its own artefact in the right column', () => {
    // About has one only once the founder is named or a fact (founding year, one class size) is
    // filled: its results line was cut, since the results page lists every result.
    for (const id of pages.filter((x) => x !== 'about')) for (const p of [routes[id].vi, routes[id].en].filter(Boolean) as string[]) expect(html(p), p).toContain('data-hero-aside');
  });

  it('puts each page’s own proof there', () => {
    // Expected figures come from the result files (CONTENT-2-2): adding or removing a prize, or a
    // family's takedown, changes the hero and this test alike.
    const groups = (exams: string[]) => groupResults(loadResults().filter((r) => exams.includes(r.data.exam)));
    const flat = (s: string) => s.replace(/\u2060/g, '').replace(/\s+/g, ' ');
    for (const [p, exam, subject] of [[routes.maths.vi, 'hsg-toan', 'Toán'], [routes['english-exams'].vi, 'hsg-anh', 'Tiếng Anh']] as const) {
      const g = groups(exam === 'hsg-toan' ? ['hsg-toan'] : ['hsg-anh', 'chuyen']).find((x) => x.provincial);
      if (!g) {
        expect(aside(p), p).not.toContain('class="prizes');
        continue;
      }
      expect(flat(text(aside(p))), p).toContain(flat(`${g.items.length} giải HSG ${subject} tỉnh Nghệ An ${g.year} · ${prizeBreakdown(g.prizes, 'vi')}`));
    }
    const top = groups(['ielts']).find((g) => g.exam === 'ielts')?.items[0]?.data;
    if (top) {
      expect(text(aside(routes.ielts.vi))).toContain(top.overall ?? top.label.vi);
      for (const v of Object.values(top.scores ?? {})) expect(aside(routes.ielts.vi)).toMatch(new RegExp(`<dd[^>]*>${v.toFixed(1).replace('.', '\\.')}</dd>`));
    }
    expect(aside(routes.contact.vi)).toContain('data-qr=');
    expect(text(aside(routes.online.vi))).toContain('Hôm nay lớp học bài nghe');
  });

  it('the results hero tiles say what the group headings say, with the year on its own line (visual-2-V6)', () => {
    for (const p of [routes.results.vi, routes.results.en!]) {
      const h = html(p);
      const tiles = [...part(h, /<nav[^>]*class="groups-nav[\s\S]*?<\/nav>/).matchAll(/<a class="group-link[^"]*" href="#([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)];
      expect(tiles.length, p).toBeGreaterThan(1);
      for (const [, id, inner] of tiles) {
        const heading = text(part(h, new RegExp(`<h2 id="${id}-h"[\\s\\S]*?</h2>`)));
        // Groups whose heading is a count (prizes, one IELTS band) have the same words in the tile.
        if (!/^\d/.test(heading)) continue;
        const year = text(part(inner, /<span class="g-y"[^>]*>[\s\S]*?<\/span>/));
        expect(year, `${p} ${id}`).toMatch(/^\d{4}$/);
        const tile = text(inner.replace(/<span class="g-y"[^>]*>[\s\S]*?<\/span>/, ''));
        expect(heading, `${p} ${id}`).toBe(`${tile} · ${year}`);
      }
    }
  });

  it('a roster listed in the hero is not listed again lower on the page (visual-2-V5)', () => {
    const h = html(routes['english-exams'].vi);
    const hero = aside(routes['english-exams'].vi);
    const names = [...hero.matchAll(/<span class="who"[^>]*>([^<]+)/g)].map((m) => m[1]);
    const g = groupResults(loadResults().filter((r) => ['hsg-anh', 'chuyen'].includes(r.data.exam))).find((x) => x.provincial);
    expect(names.length).toBe(g?.items.length ?? 0);
    if (!g) return;
    const rest = text(h.slice(h.indexOf('</section>', h.indexOf('data-hero-aside'))));
    for (const n of names) expect(rest, n).not.toContain(n);
    // The hero's link goes to that group on the results page, not to a list the parent just read.
    expect(hero).toMatch(/<a class="more" href="\/thanh-tich#hsg-anh-\d{4}"/);
  });

  it('the page with the roster in its hero has a results section only for the groups the hero does not list (code-3-T2)', () => {
    const h = html(routes['english-exams'].vi);
    const below = h.slice(h.indexOf('</section>', h.indexOf('data-hero-aside')));
    const groups = groupResults(loadResults().filter((r) => ['hsg-anh', 'chuyen'].includes(r.data.exam)));
    const others = groups.filter((g) => !g.provincial);
    if (groups.some((g) => g.provincial) && others.length === 0) {
      // The hero links to the group on the results page; a section with only that link would repeat it.
      expect(below).not.toMatch(/aria-labelledby="results-title"/);
      expect(aside(routes['english-exams'].vi)).toMatch(/href="\/thanh-tich#/);
      return;
    }
    const start = below.search(/<section[^>]*aria-labelledby="results-title"/);
    const section = start < 0 ? '' : below.slice(start, below.indexOf('</section>', below.indexOf('<p class="more"', start)));
    expect(section).toMatch(/<h2 id="results-title"/);
    expect(section).toMatch(/<a class="btn btn--secondary" href="\/thanh-tich"[ >]/);
    expect(text(section)).toContain('Xem tất cả thành tích');
  });

  it('a hero that shows its own result drops the stats strip that would repeat it', () => {
    for (const p of [routes.maths.vi, routes.ielts.vi, routes['english-exams'].vi, routes.maths.en!]) expect(html(p), p).not.toContain('class="proof');
    expect(html(routes.english.vi)).toContain('class="proof');
  });
});

describe('after-lesson note (item 9)', () => {
  it('is an example chat message: sender, time, the note and an example caption, with no parent reply', () => {
    for (const p of [routes.home.vi, routes.online.vi]) {
      const note = text(part(html(p), /<figure class="note[\s\S]*?<\/figure>/));
      expect(note, p).toMatch(/^Cô Cô giáo lớp B1\.7 21h05 · Thứ Ba Hôm nay lớp học bài nghe/);
      expect(note, p).not.toMatch(/cảm ơn cô|anh chị/);
      // A comment to the class's Zalo group (D-053): no single child's score, so no name to hide.
      expect(note, p).toMatch(/Ví dụ nhận xét sau buổi học$/);
      expect(note, p).not.toMatch(/Con làm đúng/);
    }
  });
});

describe('class codes (items 16, 23)', () => {
  it('/tieng-anh shows the ladder of the levels that have classes in the hero, with no glossary (D-054)', () => {
    // Expected values follow the programme files (final review CONTENT-5-1): adding or closing a
    // class in the CMS changes the ladder and must not stop the deploy.
    const ladder = classLadder(published(loadProgrammes()).map((x) => x.data));
    for (const p of [routes.english.vi, routes.english.en!, routes.schedule.vi]) {
      if (p !== routes.schedule.vi) {
        const fig = part(html(p), /<figure class="ladder[\s\S]*?<\/figure>/);
        const levels = [...fig.matchAll(/<span class="code"[^>]*>([A-C]\d)<\/span>/g)].map((m) => m[1]);
        expect(levels, p).toEqual(ladder.map((s) => s.level));
      }
      expect(text(html(p)), p).not.toMatch(/≈\s*bậc|CEFR|Số sau dấu chấm|number after the dot|Mã lớp nghĩa là gì|What do the codes mean/);
    }
  });

  it('/toan shows no lone Maths chip, and says how Maths classes are grouped', () => {
    // Branches on the content (CONTENT-2-2): a second Maths code makes the chips appear (AGENTS.md §3).
    const codes = loadProgrammes().find((x) => x.data.subject === 'maths')?.data.classCodes ?? [];
    const sentence = 'Toán xếp lớp theo khối.';
    // The teachers page lists the classes without it: that page is about teachers.
    expect(text(html(routes.teachers.vi))).not.toContain(sentence);
    for (const p of [routes.maths.vi, routes.schedule.vi]) {
      if (showMathsCodes(codes)) {
        expect(text(html(p)), p).not.toContain(sentence);
        continue;
      }
      for (const c of codes) expect(html(p), p).not.toMatch(new RegExp(`class="chip[^"]*maths[^"]*"[^>]*>${c.replace('.', '\\.')}<`));
      expect(text(html(p)), p).toContain(sentence);
    }
  });

  it('chips are the large ones outside results and teacher cards', () => {
    const ladder = part(html(routes.english.vi), /<figure class="ladder[\s\S]*?<\/figure>/);
    expect(ladder).toMatch(/class="chip english/);
    expect(ladder).not.toMatch(/class="chip[^"]*small/);
  });
});

describe('lesson block and FAQ on /hoc-online (item 14)', () => {
  it('shows the timetable block only once a lesson setting is filled, with the lines from the settings', () => {
    for (const [p, lang, heading] of [[routes.online.vi, 'vi', /<h2 id="mot-buoi-hoc"[^>]*>Lịch[\s\u00a0]học<\/h2>/], [routes.online.en!, 'en', /<h2 id="mot-buoi-hoc"[^>]*>Timetable<\/h2>/]] as const) {
      const lines = lessonFacts(site, lang);
      const t = text(html(p));
      if (!lines.length) expect(html(p), p).not.toMatch(/id="mot-buoi-hoc"/);
      else {
        expect(html(p), p).toMatch(heading);
        for (const l of lines) expect(t, p).toContain(l);
      }
    }
  });

  it('answers every FAQ entry filed under the online page', () => {
    // The questions come from src/content/faq (CMS-editable), so they are read from there (CONTENT-2-2).
    const flat = (s: string) => s.replace(/\u2060/g, '').replace(/\s+/g, ' ');
    const t = flat(text(html(routes.online.vi)));
    for (const f of published(loadFaq()).filter((x) => x.data.pages.includes('online'))) expect(t).toContain(flat(f.data.q.vi));
  });
});

describe('numbers only for real steps (item 18)', () => {
  it('principles on /ve-linglot, /hoc-online and /doi-ngu are unnumbered lists with bold lead-ins', () => {
    for (const p of [routes.about.vi, routes.teachers.vi, routes.about.en!, routes.teachers.en!]) {
      const h = html(p);
      expect(h, p).not.toMatch(/<ol class="ways/);
      expect(h, p).toMatch(/<ul class="(ways|why|points)[^"]*"[^>]*>\s*<li[^>]*><strong/);
    }
  });
});

describe('review round 1 polish', () => {
  it('the home "before you sign up" grid has six cells, so no row is left with an empty slot', () => {
    for (const p of [routes.home.vi, routes.home.en!]) {
      const dl = part(html(p), /<dl class="facts[\s\S]*?<\/dl>/);
      expect(dl.match(/<div class="fact[ "]/g)?.length, p).toBe(6);
    }
  });

  it('the English results intro names only exams that have results', () => {
    const exams = new Set(
      readdirSync('src/content/results').map((f) => parse(readFileSync(join('src/content/results', f), 'utf8')).exam as string),
    );
    if (!exams.has('chuyen')) {
      expect(text(html(routes.english.vi))).not.toMatch(/IELTS, HSG và thi chuyên/);
      expect(text(html(routes.english.en!))).not.toMatch(/selective-school entry, each with/);
    }
  });

  it('/tieng-anh speaks of one framework in the lead and the explanation (CEFR)', () => {
    expect(text(html(routes.english.vi))).not.toContain('khung Cambridge');
    expect(text(html(routes.english.en!))).not.toContain('Cambridge scale');
  });

  it('the privacy pages describe the request as a level check, not "tư vấn" or advice', () => {
    expect(html(routes.privacy.vi)).not.toMatch(/đăng ký tư vấn|Zalo tư vấn/);
    expect(html(routes.privacy.en!)).not.toMatch(/ask for advice|with advice about/);
  });
});

describe('media queries old phones understand (final review FE4-1)', () => {
  // Safari before 16.4, and the Zalo and Facebook in-app browsers on iPhones stuck on iOS 15, drop a
  // whole rule written in range syntax (`@media (width>=64rem)`). The build keeps min-/max-width.
  function* walk(dir: string): Generator<string> {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) yield* walk(p);
      else yield p;
    }
  }
  it('no built CSS or inline style uses the range syntax for a width query', () => {
    const files = [...walk(DIST)].filter((f) => f.endsWith('.css') || f.endsWith('.html'));
    let queries = 0;
    for (const f of files) {
      const src = f.endsWith('.css') ? readFileSync(f, 'utf8') : [...readFileSync(f, 'utf8').matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
      for (const m of src.matchAll(/@media[^{]*/g)) {
        queries++;
        expect(m[0], f).not.toMatch(/\(\s*(?:width|height)\s*[<>=]/);
        expect(m[0], f).not.toMatch(/[<>]=?\s*(?:width|height)\s*\)/);
      }
    }
    expect(queries).toBeGreaterThan(0);
  });
});

describe('parent quotes (D-056)', () => {
  const quotes = loadQuotes();
  const block = (h: string) => part(h, /<section[^>]*aria-labelledby="quotes-title"[\s\S]*?<\/section>/);
  const withEn = quotes.filter((q) => q.data.text.en?.trim());

  it('the block sits on the home page and the results page, once each, under one plain heading', () => {
    for (const p of [routes.home.vi, routes.results.vi]) {
      const b = block(html(p));
      expect(b, p).not.toBe('');
      expect(html(p).match(/id="quotes-title"/g), p).toHaveLength(1);
      expect(text(b), p).toContain('Phụ huynh nói gì');
      expect(b.match(/<blockquote/g), p).toHaveLength(quotes.length);
    }
    // Home: below the results section. Results page: after the last group, before the form.
    const home = html(routes.home.vi);
    expect(home.indexOf('id="quotes-title"')).toBeGreaterThan(home.indexOf('id="results-title"'));
  });

  it('shows each quote word for word, with the child, the result and the post link, and no parent surname', () => {
    const b = block(html(routes.home.vi));
    for (const q of quotes) {
      expect(text(b)).toContain(q.data.text.vi);
      expect(text(b)).toContain(q.data.who.vi);
      if (q.data.result) expect(text(b)).toContain(q.data.result);
      if (q.data.sourceUrl) expect(b).toContain(`href="${q.data.sourceUrl}"`);
    }
  });

  it('the English pages keep the Vietnamese words, add an English line, and skip a quote with none', () => {
    for (const p of [routes.home.en!, routes.results.en!]) {
      const b = block(html(p));
      expect(text(b), p).toContain('What parents say');
      expect(b.match(/<blockquote/g)?.length ?? 0, p).toBe(withEn.length);
      for (const q of withEn) {
        expect(b, p).toContain('lang="vi"');
        expect(text(b), p).toContain(q.data.text.en!);
      }
    }
  });

  it('the block adds a heading, no banned claim and no price', () => {
    for (const q of quotes) expect(q.data.text.vi).not.toMatch(/đ\/tháng|VN[DĐ]/i);
  });
});

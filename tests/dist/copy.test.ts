/**
 * Copy rules in the built site (critique items 10, 17, 24; polish 12): headings keep Vietnamese
 * words together, every fee block opens with the one shared sentence and shows only the fee
 * terms that are filled in, "báo phí" is gone, no placeholder from the critique ("<tên>", "<số>")
 * reaches a page, and the English calques the critique named do not come back.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { loadSettings } from '../settings';
import { describe, expect, it } from 'vitest';
import { bindCompounds, bindHeadings } from '../../src/lib/nbsp';
import { parse } from 'yaml';
import { FEE_INTRO } from '../../src/lib/fees';
import { published } from '../../src/content/query';
import { loadFaq } from '../content';

function htmlFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? (e.name === 'admin' ? [] : htmlFiles(join(dir, e.name))) : e.name.endsWith('.html') ? [join(dir, e.name)] : [],
  );
}
const decode = (s: string) =>
  s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'");
const pages = htmlFiles('dist').map((f) => {
  const html = readFileSync(f, 'utf8');
  const body = html.replace(/<head[\s\S]*?<\/head>/i, '').replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/gi, ' ');
  const attrs = [...html.matchAll(/\s(?:content|alt|aria-label|title|placeholder)="([^"]*)"/g)].map((m) => m[1]).join(' . ');
  const text = decode(`${body.replace(/<[^>]+>/g, ' ')} . ${attrs}`).replace(/\u2060/g, '').replace(/\s+/g, ' ');
  return { page: relative('dist', f).replace(/\\/g, '/'), html, text, en: /<html[^>]*lang="en"/.test(html) };
});
const site = loadSettings();

describe('headings (item 17)', () => {
  it('every h1–h3 on every page already has its Vietnamese words bound', () => {
    for (const p of pages) expect(bindHeadings(p.html) === p.html, `${p.page}: a heading splits a listed word`).toBe(true);
  });

  it('the binding is really applied: "trình độ" in a heading has a no-break space', () => {
    const h = pages.find((p) => p.page === 'hoc-online.html')!.html;
    expect(h).toMatch(/<h3[^>]*>Kiểm\u00a0tra trình\u00a0độ<\/h3>/);
  });

  it('heading-sized lines that are not headings bind their words too: FAQ questions (round 3)', () => {
    let questions = 0;
    for (const p of pages) {
      for (const m of p.html.matchAll(/<summary[^>]*>\s*<span[^>]*>([^<]*)<\/span>/g)) {
        questions++;
        expect(bindCompounds(m[1]), `${p.page}: "${m[1]}"`).toBe(m[1]);
      }
      for (const m of p.html.matchAll(/<p class="cta-text"[^>]*>([^<]*)<\/p>/g)) expect(bindCompounds(m[1]), `${p.page}: "${m[1]}"`).toBe(m[1]);
    }
    expect(questions).toBeGreaterThan(0);
    // A bound question from the content, not a fixed one (final review CONTENT-5-2): rewording or
    // removing a FAQ question in the CMS must not stop the deploy.
    const bound = published(loadFaq())
      .filter((f) => f.data.pages.includes('faq'))
      .map((f) => f.data.q.vi)
      .find((q) => bindCompounds(q) !== q && !/[&<>"']/.test(q));
    if (bound) expect(pages.find((p) => p.page === 'hoi-dap.html')!.html).toContain(`>${bindCompounds(bound)}</span>`);
  });
});

describe('fees (item 10)', () => {
  const feePages = ['index.html', 'en.html', 'lich-hoc.html', 'toan.html', 'tieng-anh.html', 'tieng-anh/ielts.html', 'tieng-anh/thi-chuyen-hsg.html', 'en/english.html', 'en/maths.html'];
  // /hoi-dap is not listed: its fee text is the FAQ answer in src/content/faq, which the centre may
  // reword (final review CONTENT-4-3); the price and "báo phí" checks below still cover it.

  it('every page that explains fees opens with the shared sentence', () => {
    for (const name of feePages) {
      const p = pages.find((x) => x.page === name)!;
      expect(p, name).toBeDefined();
      expect(p.text, name).toContain(p.en ? FEE_INTRO.en : FEE_INTRO.vi);
    }
  });

  it('shows a fee term only when the centre has filled it in', () => {
    const filled = Object.values(site.fees ?? {}).some((x) => (x as { vi?: string })?.vi?.trim());
    for (const p of pages) if (!filled) expect(p.html, p.page).not.toContain('data-fee-term');
  });

  it('never says "báo phí" or "báo giá", and never quotes a price', () => {
    for (const p of pages) {
      expect(p.text, p.page).not.toMatch(/báo phí|báo giá/i);
      expect(p.text, p.page).not.toMatch(/\d[\d.,]*\s?(?:đ|đồng|vnđ|vnd|k)(?![\p{L}\p{M}])/iu);
    }
  });
});

describe('no placeholders on screen (orchestrator ruling)', () => {
  it('no "<tên>", "<số>", "[tên]" or other bracketed blank reaches a page', () => {
    for (const p of pages) {
      expect(p.text, p.page).not.toMatch(/<\s*[\p{L} /]{1,24}\s*>/u);
      expect(p.text, p.page).not.toMatch(/\[(?:tên|số|năm|địa chỉ|name|number|n)\]/iu);
      expect(p.text, p.page).not.toMatch(/\b(?:TODO|TBD|XXX|lorem)\b/);
    }
  });
});

describe('no class codes (D-057)', () => {
  it('no page shows the code of a running class: the codes are not levels, and nobody signs up for one', () => {
    // "B1.7", "C1.1", "Toán 9.1". Levels ("B2"), scores ("IELTS 8.0") and exam names stay.
    const code = /(?<![\p{L}\d.])[A-C][12]\.\d{1,2}(?!\d)|Toán \d{1,2}\.\d|Maths \d{1,2}\.\d|mã lớp|class codes?/iu;
    for (const p of pages) expect(p.text.match(code)?.[0], p.page).toBeUndefined();
  });
});

describe('plain, confident wording (D-057)', () => {
  it('no page hedges about places, or says what Linglot does not promise', () => {
    const hedges = /nếu lớp còn chỗ|còn chỗ|nếu có thể|không hứa|chưa hài lòng|if (?:the class|there) (?:has|is) a place|if you can\b|does not promise|no promise/i;
    for (const p of pages) expect(p.text.match(hedges)?.[0], p.page).toBeUndefined();
  });

  it('the English pages say "placement test" for the entrance test, and explain HSG where they use it', () => {
    for (const p of pages.filter((x) => x.en)) {
      expect(p.text, p.page).not.toMatch(/level check|selective/i);
      // "HSG" is Vietnamese shorthand: in English it appears only in brackets after its meaning.
      for (const m of p.text.matchAll(/HSG/g)) expect(p.text.slice(m.index - 13, m.index + 4), p.page).toMatch(/competition \(HSG\)/);
    }
  });
});

describe('no one-teacher promise (D-054)', () => {
  it('no page promises the same teacher for the whole course, or mentions a teacher changing', () => {
    const banned = /suốt\s+khóa|cả\s+khóa|same\s+teacher|one\s+teacher|whole\s+course|start\s+to\s+finish|đổi\s+(?:thầy\s+cô|giáo\s+viên|người\s+dạy)|không\s+cố\s+định|teachers?\s+(?:can\s+)?chang/i;
    // Visible text and attributes (meta description, Open Graph alt), with no-break spaces as spaces.
    for (const p of pages) expect(p.text, p.page).not.toMatch(banned);
  });
});

describe('English copy (item 24, polish 12)', () => {
  it('drops the calques the critique named', () => {
    for (const p of pages.filter((x) => x.en)) {
      expect(p.text, p.page).not.toMatch(/all course long|one teacher all course|stays with the class all course/i);
      expect(p.text, p.page).not.toMatch(/knows where your child is(?! up to)/i);
    }
  });

  it('the home and online-classes headlines state what the page is (D-054)', () => {
    const t = (name: string) => pages.find((x) => x.page === name)!.text;
    expect(t('en.html')).toContain('English and Maths for grades 6–12, online and in Vinh');
    expect(t('en/online-classes.html')).toContain('Classes on Zoom or Google Meet');
  });

  it('every Vietnamese page says "học sinh", not "học viên" (AGENTS.md §6)', () => {
    for (const p of pages.filter((x) => !x.en)) expect(p.text, p.page).not.toMatch(/học viên/i);
  });
});

describe('results intros promise only what every card shows (copy-3-C1)', () => {
  const results = readdirSync('src/content/results')
    .filter((f) => f.endsWith('.yaml'))
    .map((f) => parse(readFileSync(join('src/content/results', f), 'utf8')))
    .filter((r) => r.consent === true && r.draft !== true);

  it('no intro lists "trường" / "schools" while a published result has no school', () => {
    if (results.every((r) => r.school)) return;
    for (const name of ['index.html', 'en.html', 'thanh-tich.html', 'en/results.html']) {
      const p = pages.find((x) => x.page === name)!;
      expect(p, name).toBeDefined();
      expect(p.text, name).not.toMatch(/Tên thật, trường|có tên, trường|names, schools/i);
    }
  });
});

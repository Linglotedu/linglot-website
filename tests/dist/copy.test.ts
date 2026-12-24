/**
 * Copy rules in the built site (critique items 10, 17, 24; polish 12). Headings keep Vietnamese words
 * together, every fee block opens with the one shared sentence and shows only the terms that are filled
 * in, and the words written in the code follow AGENTS.md, section 6. The texts typed in the editor are
 * held to public/admin/cms/rules.js by the editor itself and by tests/unit/content.test.ts.
 */
import { describe, expect, it } from 'vitest';
import { findClaims, WORDING } from '../../public/admin/cms/rules.js';
import { properNames } from '../../scripts/check-claims';
import { formatPhone } from '../../src/lib/contact';
import { bindCompounds, bindHeadings } from '../../src/lib/nbsp';
import { getSettings } from '../../src/lib/settings';
import { entries, isTyped, linesOf, valuesOfEntry } from '../cms';
import { builtPages, flat } from '../built';
import { loadFaq } from '../content';

const pages = builtPages();
const site = getSettings();

describe('headings (item 17)', () => {
  it('every h1–h3 on every page already has its Vietnamese words bound', () => {
    for (const p of pages) expect(bindHeadings(p.html) === p.html, `${p.page}: a heading splits a listed word`).toBe(true);
    // The binding is really applied: "kiểm tra", "trình độ" and the like have a no-break space.
    expect(pages.filter((p) => /<h[1-3][^>]*>[^<]*\u00a0/.test(p.html)).length).toBeGreaterThan(5);
  });

  it('heading-sized lines that are not headings bind their words too: FAQ questions (round 3)', () => {
    let questions = 0;
    for (const p of pages) {
      for (const m of p.html.matchAll(/<summary[^>]*>\s*<span[^>]*>([^<]*)<\/span>/g)) {
        questions++;
        expect(bindCompounds(m[1]), `${p.page}: "${m[1]}"`).toBe(m[1]);
      }
    }
    expect(questions).toBeGreaterThanOrEqual(loadFaq().length);
  });
});

describe('fees (item 10)', () => {
  const feePages = ['index.html', 'en.html', 'lich-hoc.html', 'toan.html', 'tieng-anh.html', 'tieng-anh/ielts.html', 'tieng-anh/thi-chuyen-hsg.html', 'en/english.html', 'en/maths.html'];

  it('every page that explains fees opens with the shared sentence', () => {
    for (const name of feePages) {
      const p = pages.find((x) => x.page === name)!;
      expect(p, name).toBeDefined();
      for (const line of linesOf(site.fees.intro[p.en ? 'en' : 'vi'])) expect(p.text, name).toContain(flat(line));
    }
  });

  it('shows a fee term only when the centre has filled it in', () => {
    const { payment, makeup, refund, free } = site.fees;
    if (![payment, makeup, refund, free].some((x) => x.vi)) for (const p of pages) expect(p.html, p.page).not.toContain('data-fee-term');
  });
});

describe('the words written in the code (AGENTS.md, section 6)', () => {
  const own = (re: RegExp, only: (p: (typeof pages)[number]) => boolean = () => true) =>
    pages.filter(only).flatMap((p) => (re.exec(p.own) ? [`${p.page}: "${re.exec(p.own)![0]}"`] : []));

  it('make no banned claim', () => {
    // "Số 1 Lê Lợi" is an address, wherever the code puts it in a sentence.
    for (const p of pages) expect(findClaims(p.own, properNames()), p.page).toEqual([]);
  });
  // The number of prizes is the one thing only the site may write (tests/dist/numbers.test.ts).
  it.each(Object.entries(WORDING).filter(([rule]) => rule !== 'prizeCount'))('follow the rule "%s" of the editor', (_, re) => {
    expect(own(re)).toEqual([]);
  });
  it('call a parent "bố mẹ", a student "con" or "học sinh", in English never "kids"', () => {
    expect(own(/(?<!\p{L})(?:bé|ba mẹ)(?!\p{L})|\bkids?\b/iu)).toEqual([]);
  });
  it('do not hedge about places, or say what Linglot does not promise (D-057)', () => {
    expect(own(/còn chỗ|nếu có thể|không hứa|chưa hài lòng|if (?:the class|there) (?:has|is) a place|if you can\b|does not promise|no promise/i)).toEqual([]);
  });
  it('do not promise the same teacher for the whole course, or mention a teacher changing (D-054)', () => {
    expect(own(/suốt khóa|cả khóa|same teacher|one teacher|whole course|start to finish|đổi (?:thầy cô|giáo viên|người dạy)|không cố định|teachers? (?:can )?chang/i)).toEqual([]);
  });
  it('say "placement test" in English, and explain HSG where they use it', () => {
    expect(own(/level check|selective/i, (p) => p.en)).toEqual([]);
    for (const p of pages.filter((x) => x.en)) for (const m of p.own.matchAll(/HSG/g)) expect(p.own.slice(m.index - 13, m.index + 4), p.page).toMatch(/competition \(HSG\)/);
  });
  it('state the reply time as "usually", never as a guarantee', () => {
    for (const p of pages) {
      for (const m of p.own.matchAll(/trong 1–2 giờ/g)) expect(p.own.slice(Math.max(0, m.index - 40), m.index), p.page).toMatch(/thường/i);
      for (const m of p.own.matchAll(/within 1–2 hours/g)) expect(p.own.slice(Math.max(0, m.index - 60), m.index), p.page).toMatch(/usually/i);
    }
  });
});

describe('the texts from the editor (D-060)', () => {
  // The whole content is long, filled in and unlike today's only in the rehearsal (scripts/rehearse.ts).
  it.runIf(process.env.REHEARSAL === 'full')('every field of every form shows on the site, in its language', () => {
    const missing = entries().flatMap((e) =>
      valuesOfEntry(e)
        .filter(isTyped)
        .flatMap((v) => {
          // The English names of the Vietnamese-only programmes are cards on the English page.
          const en = v.side === 'en' || /En$/.test(v.path);
          const lost = linesOf(v.value).map((s) => flat(v.path === 'phones' ? formatPhone(s) : s)).find((s) => !pages.some((p) => p.en === en && p.text.includes(s.replace(/[.,;\s]+$/, ''))));
          return lost ? [`${e.path} ${v.side}.${v.path}: "${lost}"`] : [];
        }),
    );
    expect(missing).toEqual([]);
  });

  it('a text in brackets never reaches a page: the address is filled in', () => {
    for (const p of pages) expect(p.text, p.page).not.toMatch(/\[(?:địa chỉ|address)\]/iu);
  });
});

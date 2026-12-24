import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contentEntries, contentProblems } from '../../scripts/check-claims';
import { pageText, TEXT_IDS, VI_TEXT_IDS, viPageText } from '../../src/content/pages';
import { published } from '../../src/content/query';
import { faqSchema, quoteSchema, resultSchema, teacherSchema } from '../../src/content/schemas';
import { getSettings } from '../../src/lib/settings';
import { loadFaq, loadQuotes, loadResults, loadStats, loadTeachers } from '../content';
import { settingsWith } from '../settings';

describe('the content files (rules, not today\'s values: CONTENT-2-1)', () => {
  // These tests run in `npm run verify` inside the deploy job, on content-only pushes too. They check
  // rules every valid edit keeps, never today's counts, phone numbers or names: a pinned value would
  // stop the deploy of an ordinary CMS edit (or a family's takedown), with no content-side fix.
  // tests/unit/sample-edits.test.ts applies the edits the staff guide describes and runs this project.
  it.each([
    ['results', loadResults],
    ['teachers', loadTeachers],
    ['parents\' words', loadQuotes],
    ['questions', loadFaq],
    ['totals', loadStats],
    ['settings', getSettings],
  ])('%s are in the shape the site reads', (_, load) => {
    expect(load).not.toThrow();
  });

  it.each(TEXT_IDS)('the texts of "%s" are complete', (id) => {
    expect(() => pageText(id, 'vi')).not.toThrow();
  });
  it.each(VI_TEXT_IDS)('the texts of "%s" are complete', (id) => {
    expect(() => viPageText(id)).not.toThrow();
  });

  it('hold nothing the editor would refuse to save (public/admin/cms/rules.js)', () => {
    expect(contentProblems()).toEqual([]);
  });

  it('are all files the site reads: a name ending in .yaml, in a folder it knows', () => {
    const known = ['faq', 'pages', 'quotes', 'results', 'settings', 'teachers'];
    const code = /^[a-z]+\.ts$/;
    const stray = readdirSync('src/content', { recursive: true, withFileTypes: true })
      .filter((f) => f.isFile())
      .map((f) => `${f.parentPath}/${f.name}`.replaceAll('\\', '/').replace('src/content/', ''))
      .filter((p) => !(p.endsWith('.yaml') && known.includes(p.split('/')[0]) && p.split('/').length === 2) && !code.test(p));
    expect(stray).toEqual([]);
    const pages = contentEntries().filter((e) => e.collection === 'pages').map((e) => e.slug);
    expect(pages.sort()).toEqual([...TEXT_IDS, ...VI_TEXT_IDS].sort());
  });
});

const result = { student: 'A', exam: 'IELTS', overall: '8.0', date: '8/2026', consent: true };
const quote = { vi: { order: 1, from: 'Mẹ', child: 'An', text: 'Cảm ơn thầy cô', consent: true } };
const ok = (schema: { safeParse: (x: unknown) => { success: boolean } }, x: unknown) => schema.safeParse(x).success;

describe('a family\'s consent (C5, D-030)', () => {
  // The repository is public: a file with a name in it exists only once the family has agreed.
  it('a result or a parent\'s words without it is refused', () => {
    for (const consent of [false, undefined]) {
      expect(ok(resultSchema, { ...result, consent })).toBe(false);
      expect(ok(quoteSchema, { vi: { ...quote.vi, consent } })).toBe(false);
    }
    expect(ok(resultSchema, result)).toBe(true);
    expect(ok(quoteSchema, quote)).toBe(true);
  });
});

describe('links written into an href are https only (SEC-1, D-030)', () => {
  it.each(['javascript:alert(document.domain)', 'JavaScript:alert(1)', 'data:text/html,<script>1</script>', 'http://www.facebook.com/linglotacademy', 'vbscript:x', 'https:/x'])('refuses %s', (u) => {
    expect(ok(resultSchema, { ...result, sourceUrl: u })).toBe(false);
    expect(ok(quoteSchema, { vi: { ...quote.vi, sourceUrl: u } })).toBe(false);
    expect(() => settingsWith({ contact: { vi: { messenger: u } } })).toThrow(/messenger/);
    expect(() => settingsWith({ contact: { vi: { facebook: u } } })).toThrow(/facebook/);
  });
  it('accepts an https link', () => {
    expect(ok(resultSchema, { ...result, sourceUrl: 'https://www.facebook.com/linglotacademy/posts/pfbid1' })).toBe(true);
  });
});

describe('results', () => {
  it.each([
    ['HSG Toán', { prize: 'Giải Nhì', date: '12/2026' }],
    ['HSG Tiếng Anh', { prize: 'Giải Ba', date: '12/2026' }],
    ['IELTS', { overall: '7.5' }],
    ['Cambridge', { level: 'C1 Advanced' }],
    ['English Challenge', { season: 9, prize: 'Quán quân' }],
    ['Thi chuyên', { name: 'Đỗ lớp 10 chuyên Toán' }],
    ['Kỳ thi khác', { name: 'Giải Olympic' }],
  ])('%s is refused without what gives it a name', (exam, needs) => {
    const bare = { student: 'A', exam, date: '12/2026', consent: true };
    expect(ok(resultSchema, { ...bare, ...needs })).toBe(true);
    for (const k of Object.keys(needs).filter((x) => x !== 'date')) expect(ok(resultSchema, { ...bare, ...needs, [k]: undefined }), k).toBe(false);
  });
  it('an HSG prize needs its month: the site groups them by school year (D-058)', () => {
    expect(ok(resultSchema, { ...result, exam: 'HSG Toán', prize: 'Giải Nhì', date: '2026' })).toBe(false);
    expect(ok(resultSchema, { ...result, date: '2026' })).toBe(true);
  });
  // "8" would not count in the 8.0 total and would form its own band next to 8.0 (final review FE2-7).
  it.each(['8', '8.3', '8,0', '10.0', ' 8.0'])('an IELTS overall is not written %s', (overall) => expect(ok(resultSchema, { ...result, overall })).toBe(false));
  it.each(['8.0', '7.5', '9.0'])('an IELTS overall may be %s', (overall) => expect(ok(resultSchema, { ...result, overall })).toBe(true));
});

describe('a teacher', () => {
  const vi = { order: 1, name: 'Trần Thị Mai' };
  it('is not on the site until "Hiện trên website" is on', () => {
    expect(teacherSchema.parse({ vi }).draft).toBe(true);
    expect(teacherSchema.parse({ vi: { ...vi, shown: true } }).draft).toBe(false);
  });
  it('has the Vietnamese certificates on the English page until there are English ones; empty lines are dropped', () => {
    const t = { vi: { ...vi, credentials: ['IELTS 8.5 (2024)', ' '] } };
    expect(teacherSchema.parse(t).credentials).toEqual({ vi: ['IELTS 8.5 (2024)'], en: ['IELTS 8.5 (2024)'] });
    expect(teacherSchema.parse({ ...t, en: { credentials: ['IELTS 8.5 in 2024'] } }).credentials.en).toEqual(['IELTS 8.5 in 2024']);
  });
});

describe('a question or a parent\'s words with no English', () => {
  it('has none, so the English site leaves it out', () => {
    expect(quoteSchema.parse(quote).text.en).toBeUndefined();
    expect(quoteSchema.parse({ ...quote, en: { text: ' ' } }).text.en).toBeUndefined();
    const q = faqSchema.parse({ vi: { order: 1, q: 'Hỏi?', a: 'Đáp.' }, en: { order: 1 } });
    expect([q.q.en, q.a.en, q.pages]).toEqual([undefined, undefined, []]);
  });
  it('names the child, never the parent (D-056)', () => {
    expect(quoteSchema.parse(quote).who).toEqual({ vi: 'Mẹ của An', en: 'An’s mother' });
    expect(quoteSchema.parse({ vi: { ...quote.vi, from: 'Phụ huynh' } }).who.en).toBe('An’s parent');
  });
});

describe('settings', () => {
  it('need one phone number: it is the "Gọi" button', () => {
    expect(settingsWith({ contact: { vi: { phones: ['096 170 44 35', ''] } } }).phones).toEqual(['096 170 44 35']);
    expect(() => settingsWith({ contact: { vi: { phones: [''] } } })).toThrow(/số điện thoại/);
  });
  it('leave out what the centre has not filled in', () => {
    const s = settingsWith();
    expect([s.email, s.company.name, s.founder.name.vi, s.lesson.minutes, s.fees.payment.vi]).toEqual(['', '', '', '', '']);
    expect(s.founder.repliesOnZalo).toBe(false);
  });
});

describe('published()', () => {
  it('drops drafts and what has no consent', () => {
    const rows = [{ data: { draft: true } }, { data: { draft: false } }, { data: { consent: false } }, { data: { consent: true } }];
    expect(published(rows)).toEqual([rows[1], rows[3]]);
  });
});

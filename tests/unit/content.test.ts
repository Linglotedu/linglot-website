import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import {
  faqSchema, programmeSchema, quoteSchema, resultSchema, settingsSchema, statsSchema, teacherSchema,
} from '../../src/content/schemas';
import { published } from '../../src/content/query';

const dir = (n: string) => join(process.cwd(), 'src/content', n);
const yamlFile = (p: string) => parse(readFileSync(p, 'utf8'));
const yamlDir = (n: string) =>
  readdirSync(dir(n)).filter((f) => f.endsWith('.yaml')).map((f) => yamlFile(join(dir(n), f)));
const mdDir = (n: string) =>
  readdirSync(dir(n)).filter((f) => f.endsWith('.md')).map((f) => {
    const raw = readFileSync(join(dir(n), f), 'utf8').replace(/\r\n/g, '\n');
    const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/)!;
    return { slug: f.replace(/\.md$/, ''), data: parse(m[1]), body: m[2] };
  });

describe('content passes the schemas (rules, not today\'s values: CONTENT-2-1)', () => {
  // These tests run in `npm run verify` inside the deploy job, on content-only pushes too. They check
  // rules every valid edit keeps, never today's counts, phone numbers or draft states: a pinned value
  // would stop the deploy of an ordinary CMS edit (or a family's takedown), with no content-side fix.
  // tests/unit/sample-edits.test.ts applies the edits AGENTS.md describes and runs this project.
  it('settings', () => {
    const s = settingsSchema.parse(yamlFile(join(dir('settings'), 'site.yaml')));
    expect(s.phones.length, 'the first phone is the Call button').toBeGreaterThan(0);
  });
  it('settings: fee terms are optional, one by one', () => {
    const base = settingsSchema.parse(yamlFile(join(dir('settings'), 'site.yaml')));
    const { fees: _omit, ...rest } = base;
    expect(settingsSchema.parse(rest).fees).toEqual({});
    const one = settingsSchema.parse({ ...rest, fees: { paymentModel: { vi: 'Đóng theo tháng' } } });
    expect(one.fees.paymentModel?.vi).toBe('Đóng theo tháng');
    expect(() => settingsSchema.parse({ ...rest, fees: { refund: { en: 'no vi' } } })).toThrow();
  });
  it('programmes: the four pages, each with a body', () => {
    // The four programme pages are fixed in src/pages (AGENTS.md: never added or removed).
    const items = mdDir('programmes');
    expect(items.map((i) => i.slug).sort()).toEqual(['ielts', 'thi-chuyen-hsg-anh', 'tieng-anh-cambridge', 'toan']);
    for (const i of items) {
      expect(i.body.trim().length).toBeGreaterThan(0);
      programmeSchema.parse(i.data);
    }
  });
  it('teachers', () => {
    for (const i of mdDir('teachers')) expect(teacherSchema.safeParse(i.data).success, i.slug).toBe(true);
  });
  it('results', () => {
    for (const f of readdirSync(dir('results')).filter((x) => x.endsWith('.yaml'))) {
      expect(resultSchema.safeParse(yamlFile(join(dir('results'), f))).success, f).toBe(true);
    }
  });
  it('faq', () => {
    for (const f of readdirSync(dir('faq')).filter((x) => x.endsWith('.yaml'))) {
      expect(faqSchema.safeParse(yamlFile(join(dir('faq'), f))).success, f).toBe(true);
    }
  });
  it('every stats item has a non-empty period', () => {
    const s = statsSchema.parse(yamlFile(join(dir('stats'), 'stats.yaml')));
    expect(s.items.length).toBeGreaterThan(0);
    for (const i of s.items) expect(i.period.length).toBeGreaterThan(0);
  });
  it('rejects a stat without a period', () => {
    expect(() =>
      statsSchema.parse({ items: [{ value: '1', label: { vi: 'x' }, period: '', subject: 'both' }] }),
    ).toThrow();
  });
});

describe('quotes (D-056)', () => {
  const files = readdirSync(dir('quotes')).filter((x) => x.endsWith('.yaml'));
  it('pass the schema, have consent, and name the child by first name', () => {
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      const q = quoteSchema.parse(yamlFile(join(dir('quotes'), f)));
      expect(q.consent, f).toBe(true);
      // The child's first name, never a parent's surname: "Mẹ của …" or "Phụ huynh của …".
      expect(q.who.vi, f).toMatch(/^(Mẹ|Bố|Phụ huynh) của /);
    }
  });
  it('refuse a quote without consent flag, without Vietnamese text, or with a non-https link', () => {
    const ok = { text: { vi: 'Cảm ơn thầy cô' }, who: { vi: 'Mẹ của An' }, consent: true, order: 1 };
    expect(quoteSchema.safeParse(ok).success).toBe(true);
    expect(quoteSchema.safeParse({ ...ok, consent: undefined }).success).toBe(false);
    expect(quoteSchema.safeParse({ ...ok, text: { en: 'Thanks' } }).success).toBe(false);
    expect(quoteSchema.safeParse({ ...ok, sourceUrl: 'javascript:alert(1)' }).success).toBe(false);
    expect(quoteSchema.safeParse({ ...ok, result: 'IELTS 7.0', sourceUrl: 'https://www.facebook.com/x/posts/1' }).success).toBe(true);
  });
});

describe('Cambridge results carry a level and no scale score (D-056)', () => {
  it('every Cambridge result names its CEFR level in the Vietnamese label', () => {
    for (const f of readdirSync(dir('results')).filter((x) => x.startsWith('cambridge-'))) {
      const r = yamlFile(join(dir('results'), f));
      expect(r.exam, f).toBe('cambridge');
      expect(r.label.vi, f).toMatch(/\b(A2|B1|B2|C1|C2)\b/);
      expect(r.overall, f).toBeUndefined();
      expect(r.scores, f).toBeUndefined();
    }
  });
});

describe('links written into an href are https only (SEC-1, D-030)', () => {
  const site = () => settingsSchema.parse(yamlFile(join(dir('settings'), 'site.yaml')));
  const result = { student: 'A', exam: 'ielts', label: { vi: 'x' }, date: '2026-08', consent: true };
  it.each([
    'javascript:alert(document.domain)',
    'JavaScript:alert(1)',
    'data:text/html,<script>1</script>',
    'http://www.facebook.com/linglotacademy',
    'vbscript:x',
    'https:/x',
  ])('refuses %s in sourceUrl, messenger and facebook', (u) => {
    expect(resultSchema.safeParse({ ...result, sourceUrl: u }).success).toBe(false);
    expect(settingsSchema.safeParse({ ...site(), messenger: u }).success).toBe(false);
    expect(settingsSchema.safeParse({ ...site(), facebook: u }).success).toBe(false);
  });
  it('accepts an https link', () => {
    expect(resultSchema.safeParse({ ...result, sourceUrl: 'https://www.facebook.com/linglotacademy/posts/pfbid1' }).success).toBe(true);
  });
});

describe('a provincial HSG prize says "cấp tỉnh" (final review CONTENT-2-3)', () => {
  // Only labels with the words "cấp tỉnh" are provincial prizes (isProvincial in src/lib/results.ts): a
  // label written as the site shows it ("tỉnh Nghệ An") would silently land in the group of other prizes.
  it('no HSG label names the province without "cấp tỉnh"', () => {
    for (const f of readdirSync(dir('results')).filter((x) => x.endsWith('.yaml'))) {
      const r = yamlFile(join(dir('results'), f));
      if (!String(r.exam).startsWith('hsg')) continue;
      const vi = String(r.label?.vi ?? '');
      if (/tỉnh/i.test(vi)) expect(vi, `${f}: giải cấp tỉnh phải ghi đúng chữ "cấp tỉnh" trong tên kết quả`).toMatch(/cấp tỉnh/);
    }
  });
});

describe('an IELTS overall is written with its decimal (final review FE2-7)', () => {
  const r = { student: 'A', exam: 'ielts', label: { vi: 'IELTS' }, date: '2026-08', consent: true };
  it.each(['8.0', '7.5', '9.0'])('accepts %s', (o) => expect(resultSchema.safeParse({ ...r, overall: o }).success).toBe(true));
  // "8" would not count in the 8.0 total and would form its own band next to 8.0.
  it.each(['8', '8.3', '8,0', '10.0', ' 8.0'])('refuses %s', (o) => expect(resultSchema.safeParse({ ...r, overall: o }).success).toBe(false));
});

describe('Markdown bodies carry no raw HTML (SEC-1, D-030)', () => {
  // Astro passes raw HTML in Markdown through to the page, so a <script> or an on…= attribute in a
  // programme or teacher body would run on linglot.vn from a content-only edit that deploys unreviewed.
  for (const n of ['programmes', 'teachers']) {
    it(n, () => {
      for (const i of mdDir(n)) {
        const fields = [i.body, typeof i.data.bodyEn === 'string' ? i.data.bodyEn : ''];
        for (const f of fields) expect(f, `${n}/${i.slug}`).not.toMatch(/<\/?[a-z!?][^>]*>|<[a-z]/i);
      }
    });
  }
});

describe('result files exist only with consent (C5, D-030)', () => {
  it('no result file in the public repository has consent: false', () => {
    for (const f of readdirSync(dir('results')).filter((x) => x.endsWith('.yaml'))) {
      expect(yamlFile(join(dir('results'), f)).consent, `${f}: chưa có đồng ý thì chưa tạo tệp`).toBe(true);
    }
  });
});

describe('published()', () => {
  const base = {
    student: 'A', exam: 'ielts', label: { vi: 'x' }, date: '2026-08', featured: false,
  } as const;
  it('drops results without consent', () => {
    const rows = [
      { data: resultSchema.parse({ ...base, consent: true }) },
      { data: resultSchema.parse({ ...base, student: 'B', consent: false }) },
    ];
    expect(published(rows).map((r) => r.data.student)).toEqual(['A']);
  });
  it('drops drafts', () => {
    expect(published([{ data: { draft: true } }, { data: { draft: false } }])).toHaveLength(1);
  });
});

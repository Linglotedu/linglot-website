import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import {
  faqSchema, programmeSchema, resultSchema, settingsSchema, statsSchema, teacherSchema,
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

describe('seed content passes the schemas', () => {
  it('settings', () => {
    const s = settingsSchema.parse(yamlFile(join(dir('settings'), 'site.yaml')));
    expect(s.phones).toEqual(['096 170 44 35', '0869 026 403']);
    expect(s.messenger).toBe('https://m.me/linglotacademy');
    expect(Object.keys(s.fees).sort()).toEqual(['makeup', 'neverCharged', 'paymentModel', 'refund']);
  });
  it('settings: fee terms are optional, one by one', () => {
    const base = settingsSchema.parse(yamlFile(join(dir('settings'), 'site.yaml')));
    const { fees: _omit, ...rest } = base;
    expect(settingsSchema.parse(rest).fees).toEqual({});
    const one = settingsSchema.parse({ ...rest, fees: { paymentModel: { vi: 'Đóng theo tháng' } } });
    expect(one.fees.paymentModel?.vi).toBe('Đóng theo tháng');
    expect(() => settingsSchema.parse({ ...rest, fees: { refund: { en: 'no vi' } } })).toThrow();
  });
  it('programmes', () => {
    const items = mdDir('programmes');
    expect(items.length).toBe(4);
    for (const i of items) {
      expect(i.body.trim().length).toBeGreaterThan(0);
      programmeSchema.parse(i.data);
    }
  });
  it('teachers are drafts until details arrive', () => {
    const items = mdDir('teachers');
    expect(items.map((i) => i.slug).sort()).toEqual(['co-ha', 'huong-giang', 'lam-nhi', 'thai-huu-tri']);
    for (const i of items) expect(teacherSchema.parse(i.data).draft).toBe(true);
  });
  it('results', () => {
    const items = yamlDir('results').map((r) => resultSchema.parse(r));
    expect(items.length).toBe(19);
    expect(items.every((r) => r.consent)).toBe(true);
    expect(items.filter((r) => r.featured).length).toBe(3);
    // Every result links to its own Facebook post, not just to the page.
    for (const r of items) expect(r.sourceUrl, r.student).toMatch(/^https:\/\/www\.facebook\.com\/linglotacademy\/posts\/pfbid/);
  });
  it('the Maths HSG 2026 prizes agree with the stat: 12 prizes, 6 Nhì · 4 Ba · 2 Khuyến khích', () => {
    const toan = yamlDir('results').map((r) => resultSchema.parse(r)).filter((r) => r.exam === 'hsg-toan');
    const count = (p: string) => toan.filter((r) => r.prize === p).length;
    expect(toan.length).toBe(12);
    expect([count('Giải Nhì'), count('Giải Ba'), count('Giải Khuyến khích')]).toEqual([6, 4, 2]);
    const stat = statsSchema.parse(yamlFile(join(dir('stats'), 'stats.yaml'))).items.find((i) => i.subject === 'maths')!;
    expect(stat.value).toBe('12');
    expect(stat.detail?.vi).toContain('6 Nhì · 4 Ba · 2 Khuyến khích');
  });
  it('faq', () => {
    const items = yamlDir('faq').map((r) => faqSchema.parse(r));
    expect(items.length).toBe(9);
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

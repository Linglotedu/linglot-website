import { describe, expect, it } from 'vitest';
import { alternate, hreflangs, routes, teacherPath, type PageId } from '../../src/i18n/routes';

describe('routes', () => {
  it('falls back to the other language home when no equivalent exists', () => {
    expect(alternate('schedule', 'vi')).toBe('/en');
  });
  it('maps pages across languages', () => {
    expect(alternate('teachers', 'vi')).toBe('/en/teachers');
    expect(alternate('teachers', 'en')).toBe('/doi-ngu');
    expect(alternate('home', 'en')).toBe('/');
  });
  it('builds teacher paths', () => {
    expect(teacherPath('lan', 'vi')).toBe('/doi-ngu/lan');
    expect(teacherPath('lan', 'en')).toBe('/en/teachers/lan');
  });
  it('emits vi, en and x-default for translated pages', () => {
    const h = hreflangs('home');
    expect(h).toHaveLength(3);
    expect(h.find((x) => x.hreflang === 'x-default')?.href).toBe('https://linglot.vn/');
    expect(h.find((x) => x.hreflang === 'en')?.href).toBe('https://linglot.vn/en');
  });
  it('emits nothing for pages without an English equivalent', () => {
    for (const id of ['ielts', 'english-exams', 'schedule', 'faq', 'legal'] as PageId[]) {
      expect(hreflangs(id)).toEqual([]);
    }
  });
  it('has unique vi paths with ascii slugs', () => {
    const vi = Object.values(routes).map((r) => r.vi);
    expect(new Set(vi).size).toBe(vi.length);
    for (const p of vi) expect(p).toMatch(/^[a-z0-9\-/]+$/);
  });
});

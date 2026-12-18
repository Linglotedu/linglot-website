import { describe, expect, it } from 'vitest';
import { byRank, published } from '../../src/content/query';

const r = (exam: string, extra: { id: string; date?: string; prize?: string; overall?: string; featured?: boolean }) =>
  ({ exam, date: '2026', featured: false, ...extra });

describe('byRank (results wall order)', () => {
  it('puts featured first, then prizes by rank, then IELTS by overall, then most recent', () => {
    const list = [
      r('hsg-anh', { prize: 'Giải Ba', id: 'ba' }),
      r('hsg-anh', { prize: 'Giải Nhất', id: 'nhat' }),
      r('hsg-anh', { prize: 'Giải Khuyến khích', id: 'kk' }),
      r('hsg-anh', { prize: 'Giải Nhì', id: 'nhi' }),
      r('ielts', { overall: '7.5', id: 'i75' }),
      r('ielts', { overall: '8.0', date: '2026-08', id: 'i80old' }),
      r('ielts', { overall: '8.0', date: '2026-11', id: 'i80new' }),
      r('hsg-toan', { prize: 'Giải Nhì', featured: true, id: 'feat' }),
    ];
    expect([...list].sort(byRank).map((x) => x.id)).toEqual(['feat', 'i80new', 'i80old', 'i75', 'nhat', 'nhi', 'ba', 'kk']);
  });
});

describe('published', () => {
  it('drops drafts and results without consent', () => {
    const rows = [{ data: { draft: true } }, { data: { consent: false } }, { data: {} }];
    expect(published(rows)).toHaveLength(1);
  });
});

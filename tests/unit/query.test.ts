import { describe, expect, it } from 'vitest';
import { byRank, groupResults, previewResults, published } from '../../src/content/query';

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

describe('previewResults (home and programme walls)', () => {
  type D = { exam: string; date: string; prize?: string; overall?: string; school?: string; featured?: boolean; scores?: { L: number; R: number; W: number; S: number } };
  const e = (id: string, data: D) => ({ id, data: { featured: false, ...data } });
  const s = (L: number, R: number, W: number, S: number) => ({ L, R, W, S });
  const all = [
    e('hsg-anh-ba', { exam: 'hsg-anh', date: '2026', prize: 'Giải Ba', school: 'A' }),
    e('hsg-anh-nhi-1', { exam: 'hsg-anh', date: '2026', prize: 'Giải Nhì', school: 'B' }),
    e('hsg-anh-nhi-2', { exam: 'hsg-anh', date: '2026', prize: 'Giải Nhì', school: 'C' }),
    e('hsg-toan-a', { exam: 'hsg-toan', date: '2026-12', prize: 'Giải Nhì', school: 'X' }),
    e('hsg-toan-b', { exam: 'hsg-toan', date: '2026-12', prize: 'Giải Nhì', school: 'X' }),
    e('hsg-toan-c', { exam: 'hsg-toan', date: '2026-12', prize: 'Giải Nhì', school: 'Y' }),
    e('hsg-toan-d', { exam: 'hsg-toan', date: '2026-12', prize: 'Giải Ba', school: 'Z' }),
    e('ielts-old', { exam: 'ielts', date: '2026-08-08', overall: '8.0', featured: true, scores: s(8.5, 8.5, 7, 7) }),
    e('ielts-r9', { exam: 'ielts', date: '2026-08-08', overall: '8.0', featured: true, scores: s(8.5, 9, 7, 7) }),
    e('ielts-new', { exam: 'ielts', date: '2026-11', overall: '8.0', featured: true, scores: s(8, 8.5, 7, 7.5) }),
  ];

  it('opens with a Maths prize and takes Maths, IELTS and English HSG in turn', () => {
    expect(previewResults(all).map((x) => x.id)).toEqual(['hsg-toan-a', 'ielts-r9', 'hsg-anh-nhi-1', 'hsg-toan-c', 'ielts-new', 'hsg-anh-nhi-2']);
  });

  it('shows two prizes of the same rank from different schools before a second from one school', () => {
    const toan = previewResults(all.filter((x) => x.data.exam === 'hsg-toan'), 3).map((x) => x.data.school);
    expect(toan).toEqual(['X', 'Y', 'X']);
  });

  it('never lets a lower prize jump ahead to vary the school', () => {
    const toan = previewResults(all.filter((x) => x.data.exam === 'hsg-toan'), 4).map((x) => x.data.prize);
    expect(toan).toEqual(['Giải Nhì', 'Giải Nhì', 'Giải Nhì', 'Giải Ba']);
  });

  it('keeps going with what is left when one exam runs out', () => {
    expect(previewResults(all, 10)).toHaveLength(10);
    expect(previewResults([], 6)).toEqual([]);
  });
});

describe('groupResults (results page)', () => {
  const e = (id: string, exam: string, date: string, extra: Record<string, unknown> = {}) => ({
    id,
    data: { exam, date, label: { vi: exam.startsWith('hsg') ? 'HSG cấp tỉnh, x' : 'IELTS' }, ...extra },
  });
  const groups = groupResults([
    e('i1', 'ielts', '2026-08', { overall: '8.0' }),
    e('i2', 'ielts', '2026-11', { overall: '7.5' }),
    e('i3', 'ielts', '2026-08', { overall: '8.0', scores: { L: 8.5, R: 9, W: 7, S: 7 } }),
    e('i4', 'ielts', '2026-11', { overall: '8.0', scores: { L: 8, R: 8.5, W: 7, S: 7.5 } }),
    e('a1', 'hsg-anh', '2026', { prize: 'Giải Ba' }),
    e('t1', 'hsg-toan', '2026-12', { prize: 'Giải Ba' }),
    e('t2', 'hsg-toan', '2026-12', { prize: 'Giải Nhì' }),
    e('t3', 'hsg-toan', '2026-12', { prize: 'Giải Khuyến khích' }),
    e('t0', 'hsg-toan', '2025', { prize: 'Giải Nhì' }),
    e('tc', 'hsg-toan', '2026', { prize: 'Giải Nhất', label: { vi: 'HSG Toán cấp thành phố, Giải Nhất' } }),
  ]);

  it('puts Maths first, newest year first, provincial prizes before other HSG results', () => {
    expect(groups.map((g) => g.id)).toEqual(['hsg-toan-2026', 'hsg-toan-2026-khac', 'hsg-toan-2025', 'hsg-anh-2026', 'ielts-2026']);
    expect(groups.map((g) => g.provincial)).toEqual([true, false, true, true, false]);
  });

  it('orders a group by prize and counts prizes and IELTS bands', () => {
    expect(groups[0].items.map((x) => x.id)).toEqual(['t2', 't1', 't3']);
    expect(groups[0].prizes).toEqual([['Giải Nhì', 1], ['Giải Ba', 1], ['Giải Khuyến khích', 1]]);
    expect(groups.at(-1)!.bands).toEqual([['8.0', 3], ['7.5', 1]]);
    // The 8.0 with Reading 9.0 leads its group, then the newer 8.0.
    expect(groups.at(-1)!.items.map((x) => x.id)).toEqual(['i3', 'i4', 'i1', 'i2']);
  });
});

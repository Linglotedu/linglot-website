import { describe, expect, it } from 'vitest';
import { groupResults, previewResults, published, resultTeacherNames } from '../../src/content/query';

describe('published', () => {
  it('drops drafts and results without consent', () => {
    const rows = [{ data: { draft: true } }, { data: { consent: false } }, { data: {} }];
    expect(published(rows)).toHaveLength(1);
  });
});

describe('resultTeacherNames', () => {
  it('names published teachers on results, but never a draft or a public-school teacher (SPEC3-1)', () => {
    const names = resultTeacherNames([
      { id: 'co-ha', data: { name: 'Cô Hà', draft: false } },
      { id: 'nhap', data: { name: 'Nháp', draft: true } },
      { id: 'cong-lap', data: { name: 'Thầy Công Lập', draft: false, publicSchool: true } },
    ]);
    expect([...names.entries()]).toEqual([['co-ha', 'Cô Hà']]);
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

  it('takes one of each kind before a second Maths prize: Maths, IELTS, English HSG, the contest, Cambridge (D-057)', () => {
    const more = [
      ...all,
      e('champion', { exam: 'english-challenge', date: '2026-08-13', prize: 'Quán quân' }),
      e('cambridge-c1', { exam: 'cambridge', date: '2026-09-12' }),
    ];
    expect(previewResults(more).map((x) => x.id)).toEqual(['hsg-toan-a', 'ielts-r9', 'hsg-anh-nhi-1', 'champion', 'cambridge-c1', 'hsg-toan-c']);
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
    e('a1', 'hsg-anh', '2026-12', { prize: 'Giải Ba' }),
    e('t1', 'hsg-toan', '2026-12', { prize: 'Giải Ba' }),
    e('t2', 'hsg-toan', '2026-12', { prize: 'Giải Nhì' }),
    e('t3', 'hsg-toan', '2026-12', { prize: 'Giải Khuyến khích' }),
    e('t4', 'hsg-toan', '2027-03', { prize: 'Giải Khuyến khích' }),
    e('t0', 'hsg-toan', '2026-03', { prize: 'Giải Nhì' }),
    e('ty', 'hsg-toan', '2026', { prize: 'Giải Ba' }),
    e('tc', 'hsg-toan', '2026', { prize: 'Giải Nhất', label: { vi: 'HSG Toán cấp thành phố, Giải Nhất' } }),
  ]);

  it('puts Maths first, newest first, provincial prizes by school year and before other HSG results of a year', () => {
    expect(groups.map((g) => g.id)).toEqual(['hsg-toan-2026-2027', 'hsg-toan-2026', 'hsg-toan-2026-khac', 'hsg-toan-2025-2026', 'hsg-anh-2026-2027', 'ielts-2026']);
    expect(groups.map((g) => g.year)).toEqual(['2026–2027', '2026', '2026', '2025–2026', '2026–2027', '2026']);
    expect(groups.map((g) => g.provincial)).toEqual([true, true, false, true, true, false]);
  });

  it('keeps the prizes of one competition together and those of an earlier school year apart, so no total stands over the wrong ones (D-058)', () => {
    const ids = (id: string) => groups.find((g) => g.id === id)!.items.map((x) => x.id);
    expect(ids('hsg-toan-2026-2027')).toEqual(['t2', 't1', 't4', 't3']);
    expect(ids('hsg-toan-2025-2026')).toEqual(['t0']);
    // A date without a month does not say which school year: a group of its own, with no total.
    expect(ids('hsg-toan-2026')).toEqual(['ty']);
  });

  it('orders a group by prize, score and best skill', () => {
    expect(groups[0].items.map((x) => x.id)).toEqual(['t2', 't1', 't4', 't3']);
    // The 8.0 with Reading 9.0 leads its group, then the newer 8.0.
    expect(groups.at(-1)!.items.map((x) => x.id)).toEqual(['i3', 'i4', 'i1', 'i2']);
  });
});

describe('Cambridge results (D-056)', () => {
  const e = (id: string, label: string, date = '2026-09-12') => ({ id, data: { exam: 'cambridge', date, label: { vi: label } } });
  it('groups them by year and lists the higher level first', () => {
    const groups = groupResults([
      e('a-b1', 'Cambridge B1 Preliminary'),
      e('b-c1', 'Cambridge C1 Advanced'),
      e('c-b1', 'Cambridge B1 Preliminary', '2026-03-21'),
    ]);
    expect(groups.map((g) => g.id)).toEqual(['cambridge-2026']);
    expect(groups[0].items.map((i) => i.id)).toEqual(['b-c1', 'a-b1', 'c-b1']);
    expect(groups[0].provincial).toBe(false);
  });
});

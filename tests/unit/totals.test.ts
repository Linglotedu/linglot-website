import { describe, expect, it } from 'vitest';
import { computeTotals } from '../../src/content/totals';

const r = (exam: string, date: string, extra: Record<string, unknown> = {}) => ({
  exam,
  date,
  label: { vi: exam.startsWith('hsg') ? 'HSG cấp tỉnh, Giải Ba' : 'IELTS' },
  ...extra,
});

describe('computeTotals', () => {
  const stats = [
    { key: 'hsg-toan' as const, value: '12', period: '2026' },
    { key: 'hsg-anh' as const, value: '4', period: '2026' },
    { key: 'ielts' as const, value: '8.0', period: '2026' },
  ];

  it('counts provincial prizes and IELTS scores in the year of each stat', () => {
    const t = computeTotals(
      [
        r('hsg-toan', '2026-12'),
        r('hsg-toan', '2026-12'),
        r('hsg-toan', '2027-03'),
        r('hsg-toan', '2026-05', { label: { vi: 'HSG Toán cấp thành phố, Giải Nhất' } }),
        r('hsg-anh', '2026'),
        r('ielts', '2026-08-08', { overall: '8.0', scores: { L: 8.5, R: 9, W: 7, S: 7 } }),
        r('ielts', '2026-11', { overall: '8.0', scores: { L: 8, R: 8.5, W: 7, S: 7.5 } }),
        r('ielts', '2026-11', { overall: '7.5' }),
      ],
      stats,
    );
    expect(t.hsgToan).toEqual({ year: '2026', count: 2 });
    expect(t.hsgAnh).toEqual({ year: '2026', count: 1 });
    expect(t.ielts).toEqual({ year: '2026', count: 2, band: '8.0', topReading: '9.0', topReadingCount: 1 });
  });

  it('follows the stats year when it moves on', () => {
    const t = computeTotals([r('hsg-toan', '2026-12'), r('hsg-toan', '2027-03')], [{ key: 'hsg-toan', value: '1', period: '2027' }]);
    expect(t.hsgToan).toEqual({ year: '2027', count: 1 });
  });

  it('falls back to the latest year with results when no stat names the exam', () => {
    const t = computeTotals([r('hsg-anh', '2025'), r('hsg-anh', '2026'), r('hsg-anh', '2026')], []);
    expect(t.hsgAnh).toEqual({ year: '2026', count: 2 });
    expect(t.hsgToan.count).toBe(0);
  });
});

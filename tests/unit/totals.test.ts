import { describe, expect, it } from 'vitest';
import { inPeriod, periodText, schoolYear, totalFor } from '../../src/content/totals';

describe('totals are the ones the centre announces, never a count of the results on the site (D-058)', () => {
  const stats = [
    { key: 'hsg-toan', value: '12', period: '2026–2027' },
    { key: 'ielts', value: '8.0', period: '2026' },
    { value: '5', period: '2026' },
  ];

  it('finds the announced total of an exam', () => {
    expect(totalFor(stats, 'hsg-toan')?.value).toBe('12');
    expect(totalFor(stats, 'ielts')?.period).toBe('2026');
    expect(totalFor(stats, 'hsg-anh')).toBeUndefined();
  });

  it('gives a group of prizes its total only when the centre announced one for the same school year', () => {
    expect(totalFor(stats, 'hsg-toan', '2026–2027')?.value).toBe('12');
    // Prizes added from another school year have no announced total, so no number is printed over them.
    expect(totalFor(stats, 'hsg-toan', '2025–2026')).toBeUndefined();
    expect(totalFor(stats, 'hsg-toan', '2027–2028')).toBeUndefined();
  });

  it('reads the school year from a date that has a month: September to August', () => {
    expect(['2026-09', '2026-12', '2027-01-20', '2027-03', '2027-08'].map(schoolYear)).toEqual(Array(5).fill('2026–2027'));
    expect(schoolYear('2026-03')).toBe('2025–2026');
    expect(schoolYear('2026')).toBeUndefined();
  });

  it('knows which results a period covers', () => {
    expect(inPeriod('2026-12', '2026–2027')).toBe(true);
    expect(inPeriod('2027-03', '2026–2027')).toBe(true);
    // A prize of March 2026 was won in the school year before: it is not one of these twelve.
    expect(inPeriod('2026-03', '2026–2027')).toBe(false);
    expect(inPeriod('2026-08-08', '2026')).toBe(true);
    expect(inPeriod('2025-08-08', '2026')).toBe(false);
  });

  it('writes a school year with one dash, however it was typed', () => {
    for (const p of ['2026–2027', '2026-2027', '2026 - 2027', '2026 – 2027']) expect(periodText(p)).toBe('2026–2027');
    expect(periodText('2026')).toBe('2026');
  });
});

import { describe, expect, it } from 'vitest';
import { inPeriod, periodText, schoolYear, statsFrom, totalFor } from '../../src/content/totals';
import { totalSentence } from '../../src/lib/results';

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

describe('the figures written from the counts in "Số liệu thành tích" (D-060)', () => {
  const totals = {
    maths: { year: '2026-2027', first: 0, second: 6, third: 4, consolation: 2 },
    english: { year: '2026–2027', second: 1, third: 2 },
    ielts: { year: '2026', score: '8.0', skill: 'Đọc', skillScore: '9.0' },
  } as const;
  const [maths, english, ielts] = statsFrom(totals, []);

  it('adds the prizes up and words them in both languages, leaving out a prize nobody won', () => {
    expect(maths).toMatchObject({
      key: 'hsg-toan',
      value: '12',
      period: '2026–2027',
      label: { vi: 'giải HSG Toán tỉnh Nghệ An', en: 'Nghệ An provincial Maths prizes' },
      detail: { vi: '6 giải Nhì · 4 giải Ba · 2 giải Khuyến khích', en: '6 second prizes · 4 third prizes · 2 honourable mentions' },
    });
    expect([english.value, english.detail?.en]).toEqual(['3', '1 second prize · 2 third prizes']);
  });

  it('gives the IELTS score with the skill score, when there is one', () => {
    expect(ielts).toMatchObject({ value: '8.0', label: { vi: 'điểm IELTS', en: 'IELTS' }, detail: { vi: 'có bạn đạt 9.0 kỹ năng Đọc', en: 'including 9.0 in Reading' } });
    expect(statsFrom({ ielts: { year: '2026', score: '8.0' } }, [])[0].detail).toBeUndefined();
    expect(statsFrom({ ielts: { year: '2026', score: '8.0', skill: 'Đọc' } }, [])[0].detail).toBeUndefined();
  });

  it('is never smaller than what the site lists for the same year', () => {
    const prize = (p: string, date = '2027-03') => ({ exam: 'hsg-toan', date, prize: p });
    const listed = [prize('Giải Nhất'), ...Array(7).fill(prize('Giải Nhì')), prize('Giải Ba', '2026-03')];
    // One first prize and a seventh second prize are listed; the third prize of March 2026 is from the year before.
    expect(statsFrom(totals, listed)[0]).toMatchObject({ value: '14', detail: { vi: '1 giải Nhất · 7 giải Nhì · 4 giải Ba · 2 giải Khuyến khích' } });
    const test = (overall: string, R: number, date = '2026-10') => ({ exam: 'ielts', date, overall, scores: { L: 9, R, W: 7, S: 7 } });
    expect(statsFrom(totals, [test('8.5', 8.5)])[2]).toMatchObject({ value: '8.5', detail: { vi: 'có bạn đạt 9.0 kỹ năng Đọc' } });
    expect(statsFrom(totals, [test('8.5', 9, '2025-10')])[2].value).toBe('8.0');
  });

  it('leaves a figure out while there is nothing to say', () => {
    expect(statsFrom({}, [])).toEqual([]);
    expect(statsFrom({ maths: { year: '2026–2027' } }, [])).toEqual([]);
  });

  it('closes a page description with a total', () => {
    expect(totalSentence(maths, 'vi')).toBe('Năm học 2026–2027, học sinh Linglot đạt 12 giải HSG Toán tỉnh Nghệ An.');
    expect(totalSentence(maths, 'en')).toBe('12 Nghệ An provincial Maths prizes in 2026–2027.');
    expect(totalSentence(ielts, 'vi')).toBe('Năm 2026, học sinh Linglot đạt IELTS 8.0, có bạn đạt 9.0 kỹ năng Đọc.');
    expect(totalSentence(ielts, 'en')).toBe('IELTS 8.0, including 9.0 in Reading in 2026.');
  });
});

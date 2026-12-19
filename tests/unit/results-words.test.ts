import { describe, expect, it } from 'vitest';
import { cambridgeLevel, figureOf, groupTitle, kickerOf, levelRank, prizeNoun, prizeShort, resultsOfTeacher, whenOf } from '../../src/lib/results';

const toan = { exam: 'hsg-toan', date: '2026-12', prize: 'Giải Nhì', label: { vi: 'HSG Toán cấp tỉnh, Giải Nhì', en: 'Provincial Maths HSG, second prize' } };
const ielts = { exam: 'ielts', date: '2026-08-08', overall: '8.0', label: { vi: 'IELTS 8.0', en: 'IELTS 8.0' } };

describe('result wording', () => {
  it('names the province on provincial prizes, in both languages', () => {
    expect(kickerOf(toan, 'vi')).toBe('HSG Toán tỉnh Nghệ An');
    expect(kickerOf(toan, 'en')).toBe('Nghệ An provincial Maths HSG');
    expect(kickerOf({ ...toan, label: { vi: 'HSG Toán cấp thành phố, Giải Nhì' } }, 'vi')).toBe('HSG Toán cấp thành phố');
  });

  it('on English pages, a result with no English label gets an English kicker from its exam, not the Vietnamese label (FE4-3)', () => {
    expect(kickerOf({ ...toan, label: { vi: 'HSG Toán cấp tỉnh, Giải Ba' } }, 'en')).toBe('Nghệ An provincial Maths HSG');
    expect(kickerOf({ ...toan, label: { vi: 'HSG Tiếng Anh cấp trường, Giải Nhì', en: ' ' }, exam: 'hsg-anh' }, 'en')).toBe('English HSG');
    expect(kickerOf({ ...ielts, label: { vi: 'IELTS 8.0' } }, 'en')).toBe('IELTS');
    expect(kickerOf({ exam: 'chuyen', date: '2026', label: { vi: 'Đỗ lớp 10 chuyên Anh' } }, 'en')).toBe('Selective high-school entry');
    // "other" has no English name: the Vietnamese label is all there is.
    expect(kickerOf({ exam: 'other', date: '2026', label: { vi: 'Giải Olympic' } }, 'en')).toBe('Giải Olympic');
  });

  it('shows the month of an IELTS test when the date has one (critique item 25), the year otherwise', () => {
    expect(whenOf(ielts, 'vi')).toBe('08/2026');
    expect(whenOf(ielts, 'en')).toBe('Aug 2026');
    expect(whenOf({ ...ielts, date: '2026' }, 'vi')).toBe('2026');
    expect(whenOf(toan, 'vi')).toBe('2026');
  });

  it('words prizes and group titles the way the stats strip does', () => {
    expect(prizeShort('Giải Khuyến khích', 'vi')).toBe('Khuyến khích');
    expect(prizeShort('Giải Nhì', 'en')).toBe('Second');
    expect(prizeShort('Giải Khuyến khích', 'en')).toBe('Honourable mention');
    expect(groupTitle('hsg-anh', true, 'vi')).toBe('HSG Tiếng Anh tỉnh Nghệ An');
    expect(groupTitle('hsg-toan', true, 'en')).toBe('Nghệ An provincial Maths HSG');
    expect(prizeNoun('hsg-toan', 'vi', 12)).toBe('giải HSG Toán tỉnh Nghệ An');
    expect(prizeNoun('hsg-anh', 'en', 4)).toBe('Nghệ An provincial English HSG prizes');
    // One prize in a new year's group (final review FE-5).
    expect(prizeNoun('hsg-toan', 'en', 1)).toBe('Nghệ An provincial Maths HSG prize');
    expect(prizeNoun('hsg-toan', 'vi', 1)).toBe('giải HSG Toán tỉnh Nghệ An');
  });
});

describe('Cambridge results (D-056)', () => {
  const c1 = { exam: 'cambridge', date: '2026-09-12', label: { vi: 'Cambridge C1 Advanced', en: 'Cambridge C1 Advanced' } };
  const b1 = { exam: 'cambridge', date: '2026-03-21', label: { vi: 'Cambridge B1 Preliminary', en: 'Cambridge B1 Preliminary' } };
  it('shows the CEFR level as the figure and the exam name as the kicker, with no scale score', () => {
    expect(cambridgeLevel(c1)).toBe('C1');
    expect(figureOf(c1, 'vi')).toBe('C1');
    expect(figureOf(b1, 'en')).toBe('B1');
    expect(kickerOf(c1, 'vi')).toBe('Cambridge Advanced');
    expect(kickerOf(b1, 'en')).toBe('Cambridge Preliminary');
    expect(kickerOf({ ...b1, label: { vi: 'Cambridge B1 Preliminary' } }, 'en')).toBe('Cambridge');
  });
  it('has no level on other exams, and ranks a higher level first', () => {
    expect(cambridgeLevel(ielts)).toBeUndefined();
    expect(figureOf(ielts, 'vi')).toBe('8.0');
    expect(levelRank(c1)).toBeGreaterThan(levelRank(b1));
    expect(levelRank(ielts)).toBe(0);
  });
  it('shows the year, and the group has its own title', () => {
    expect(whenOf(c1, 'vi')).toBe('2026');
    expect(groupTitle('cambridge', false, 'vi')).toBe('Chứng chỉ Cambridge');
    expect(groupTitle('cambridge', false, 'en')).toBe('Cambridge certificates');
  });
});

describe('results on a teacher profile (D-040)', () => {
  const results = [
    { id: 'a', data: { teacher: 'co-ha', classCode: 'C1.1' } },
    { id: 'b', data: { classCode: 'C1.1' } },
    { id: 'c', data: { teacher: 'lam-nhi', classCode: 'C1.1' } },
  ];
  it('lists only results whose teacher field names the teacher, never by class code alone', () => {
    expect(resultsOfTeacher(results, { id: 'co-ha', data: {} }).map((r) => r.id)).toEqual(['a']);
    expect(resultsOfTeacher(results, { id: 'huong-giang', data: {} })).toEqual([]);
  });
  it('lists none for a teacher who also teaches at a public school', () => {
    expect(resultsOfTeacher(results, { id: 'co-ha', data: { publicSchool: true } })).toEqual([]);
  });
});

import { describe, expect, it } from 'vitest';
import { cambridgeLevel, EXAMS, examShort, figureOf, groupNoun, groupTitle, kickerOf, levelRank, prizeNoun, prizeShort, resultsOfTeacher, whenOf } from '../../src/lib/results';

const toan = { exam: 'hsg-toan', date: '2026-12', prize: 'Giải Nhì', label: { vi: 'HSG Toán cấp tỉnh, Giải Nhì', en: 'Provincial Maths competition, second prize' } };
const ielts = { exam: 'ielts', date: '2026-08-08', overall: '8.0', label: { vi: 'IELTS 8.0', en: 'IELTS 8.0' } };

describe('result wording', () => {
  it('names the province on provincial prizes, in both languages', () => {
    expect(kickerOf(toan, 'vi')).toBe('HSG Toán tỉnh Nghệ An');
    expect(kickerOf(toan, 'en')).toBe('Nghệ An provincial Maths competition');
    expect(kickerOf({ ...toan, label: { vi: 'HSG Toán cấp thành phố, Giải Nhì' } }, 'vi')).toBe('HSG Toán cấp thành phố');
  });

  it('on English pages, a result with no English label gets an English kicker from its exam, not the Vietnamese label (FE4-3)', () => {
    expect(kickerOf({ ...toan, label: { vi: 'HSG Toán cấp tỉnh, Giải Ba' } }, 'en')).toBe('Nghệ An provincial Maths competition');
    expect(kickerOf({ ...toan, label: { vi: 'HSG Tiếng Anh cấp trường, Giải Nhì', en: ' ' }, exam: 'hsg-anh' }, 'en')).toBe('English competition');
    expect(kickerOf({ ...ielts, label: { vi: 'IELTS 8.0' } }, 'en')).toBe('IELTS');
    expect(kickerOf({ exam: 'chuyen', date: '2026', label: { vi: 'Đỗ lớp 10 chuyên Anh' } }, 'en')).toBe('Specialised high school entrance');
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
    expect(groupTitle('hsg-toan', true, 'en')).toBe('Nghệ An provincial Maths competition');
    expect(prizeNoun('hsg-toan', 'vi', 12)).toBe('giải HSG Toán tỉnh Nghệ An');
    expect(prizeNoun('hsg-anh', 'en', 4)).toBe('Nghệ An provincial English prizes');
    // One prize in a new year's group (final review FE-5).
    expect(prizeNoun('hsg-toan', 'en', 1)).toBe('Nghệ An provincial Maths prize');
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

describe('the English Challenge champion (D-057)', () => {
  const champion = { exam: 'english-challenge', date: '2026-08-13', prize: 'Quán quân', label: { vi: 'English Challenge mùa 9 · Nghệ An, Quán quân', en: 'English Challenge season 9 · Nghệ An, champion' } };
  it('shows the title as the figure and the contest, with its province, as the kicker', () => {
    expect(figureOf(champion, 'vi')).toBe('Quán quân');
    expect(figureOf(champion, 'en')).toBe('Champion');
    expect(kickerOf(champion, 'vi')).toBe('English Challenge mùa 9 · Nghệ An');
    expect(kickerOf(champion, 'en')).toBe('English Challenge season 9 · Nghệ An');
    expect(kickerOf({ ...champion, label: { vi: champion.label.vi } }, 'en')).toBe('English Challenge');
    expect(whenOf(champion, 'vi')).toBe('2026');
  });
});

describe('groupNoun: the words after a count, on a group heading and on its tile (D-057)', () => {
  const g = (exam: string, n: number, extra: Partial<{ provincial: boolean; prizes: Array<[string, number]>; bands: Array<[string, number]> }> = {}) =>
    ({ exam, provincial: false, prizes: [], bands: [], items: Array.from({ length: n }), ...extra });
  it('names each kind of result, in both languages', () => {
    expect(groupNoun(g('hsg-toan', 12, { provincial: true }), 'vi')).toBe('giải HSG Toán tỉnh Nghệ An');
    expect(groupNoun(g('hsg-anh', 4, { provincial: true }), 'en')).toBe('Nghệ An provincial English prizes');
    expect(groupNoun(g('hsg-anh', 2), 'vi')).toBe('giải HSG Tiếng Anh khác');
    expect(groupNoun(g('ielts', 3, { bands: [['8.0', 3]] }), 'vi')).toBe('học sinh đạt IELTS 8.0');
    expect(groupNoun(g('ielts', 3, { bands: [['8.0', 3]] }), 'en')).toBe('students with IELTS 8.0');
    expect(groupNoun(g('ielts', 8, { bands: [['8.0', 3], ['7.0', 5]] }), 'vi')).toBe('kết quả IELTS');
    expect(groupNoun(g('cambridge', 9), 'vi')).toBe('chứng chỉ Cambridge');
    expect(groupNoun(g('cambridge', 1), 'en')).toBe('Cambridge certificate');
  });
  it('says "quán quân" only when every result in the group is one', () => {
    expect(groupNoun(g('english-challenge', 1, { prizes: [['Quán quân', 1]] }), 'vi')).toBe('quán quân English Challenge');
    expect(groupNoun(g('english-challenge', 1, { prizes: [['Quán quân', 1]] }), 'en')).toBe('English Challenge champion');
    expect(groupNoun(g('english-challenge', 2, { prizes: [['Quán quân', 1], ['Giải Nhì', 1]] }), 'vi')).toBe('giải English Challenge');
  });
  it('gives every exam a title and a short name in both languages', () => {
    for (const exam of EXAMS) for (const lang of ['vi', 'en'] as const) {
      expect(groupTitle(exam, false, lang), exam).toBeTruthy();
      expect(examShort(exam, lang), exam).toBeTruthy();
      expect(groupNoun(g(exam, 1), lang), exam).toBeTruthy();
      if (exam !== 'other') expect(examShort(exam, lang), exam).not.toMatch(/Khác|Other/);
    }
  });
});

describe('results on a teacher profile (D-040)', () => {
  const results = [
    { id: 'a', data: { teacher: 'co-ha' } },
    { id: 'b', data: {} },
    { id: 'c', data: { teacher: 'lam-nhi' } },
  ];
  it('lists only results whose teacher field names the teacher', () => {
    expect(resultsOfTeacher(results, { id: 'co-ha', data: {} }).map((r) => r.id)).toEqual(['a']);
    expect(resultsOfTeacher(results, { id: 'huong-giang', data: {} })).toEqual([]);
  });
  it('lists none for a teacher who also teaches at a public school', () => {
    expect(resultsOfTeacher(results, { id: 'co-ha', data: { publicSchool: true } })).toEqual([]);
  });
});

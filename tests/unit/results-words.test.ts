import { describe, expect, it } from 'vitest';
import { bindItems, cambridgeLevel, EXAMS, examShort, figureOf, groupTile, groupTitle, inPeriodVi, kickerOf, levelRank, prizeNoun, prizeShort, resultLabel, resultsOfTeacher, whenOf } from '../../src/lib/results';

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

describe('the name of a result, written from its fields (D-060)', () => {
  it.each([
    [{ exam: 'hsg-toan', prize: 'Giải Nhì' }, 'HSG Toán cấp tỉnh, Giải Nhì', 'Provincial Maths competition, second prize'],
    [{ exam: 'hsg-anh', prize: 'Giải Khuyến khích' }, 'HSG Tiếng Anh cấp tỉnh, Giải Khuyến khích', 'Provincial English competition, honourable mention'],
    [{ exam: 'ielts', overall: '7.5' }, 'IELTS 7.5', 'IELTS 7.5'],
    [{ exam: 'cambridge', level: 'C1 Advanced' }, 'Cambridge C1 Advanced', 'Cambridge C1 Advanced'],
    [{ exam: 'english-challenge', season: 9, prize: 'Quán quân' }, 'English Challenge mùa 9 · Nghệ An, Quán quân', 'English Challenge season 9 · Nghệ An, champion'],
    [{ exam: 'chuyen', name: 'Đỗ lớp 10 chuyên Toán', nameEn: 'Admitted to a specialised Maths class' }, 'Đỗ lớp 10 chuyên Toán', 'Admitted to a specialised Maths class'],
    [{ exam: 'other', name: 'Giải Olympic' }, 'Giải Olympic', undefined],
  ] as const)('%o', (r, vi, en) => {
    expect(resultLabel(r)).toEqual({ vi, en });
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

describe('groupTile: what a group shows at the top of the results page (D-058)', () => {
  const toanPrize = { data: toan };
  const score = (overall: string) => ({ data: { ...ielts, overall, label: { vi: `IELTS ${overall}` } } });
  const level = (name: string) => ({ data: { exam: 'cambridge', date: '2026-09-12', label: { vi: `Cambridge ${name}` } } });
  const contest = (prize: string) => ({ data: { exam: 'english-challenge', date: '2026-08-13', prize, label: { vi: `English Challenge mùa 9 · Nghệ An, ${prize}` } } });

  it('prints the total the centre announced, whatever the site lists', () => {
    const g = { exam: 'hsg-toan', provincial: true, year: '2026', items: [toanPrize, toanPrize] };
    const total = { value: '12', period: '2026–2027' };
    expect(groupTile(g, 'vi', total)).toEqual({ figure: '12', text: 'giải HSG Toán tỉnh Nghệ An', period: '2026–2027' });
    expect(groupTile(g, 'en', total)).toEqual({ figure: '12', text: 'Nghệ An provincial Maths prizes', period: '2026–2027' });
  });
  it('gives prizes with no announced total no number', () => {
    const g = { exam: 'hsg-toan', provincial: true, year: '2025', items: [toanPrize] };
    expect(groupTile(g, 'vi')).toEqual({ text: 'HSG Toán tỉnh Nghệ An', period: '2025' });
  });
  it('shows the leading score or level of any other group, never how many results it lists', () => {
    expect(groupTile({ exam: 'ielts', provincial: false, year: '2026', items: [score('8.0'), score('7.5'), score('7.0')] }, 'vi')).toEqual({ figure: '8.0', text: 'IELTS', period: '2026' });
    expect(groupTile({ exam: 'cambridge', provincial: false, year: '2026', items: [level('C1 Advanced'), level('B1 Preliminary')] }, 'vi')).toEqual({ figure: 'C1', text: 'Chứng chỉ Cambridge', period: '2026' });
    expect(groupTile({ exam: 'cambridge', provincial: false, year: '2026', items: [level('C1 Advanced')] }, 'en')).toEqual({ figure: 'C1', text: 'Cambridge certificates', period: '2026' });
  });
  it('names the champion of English Challenge, and otherwise only the contest', () => {
    const g = (prize: string) => ({ exam: 'english-challenge', provincial: false, year: '2026', items: [contest(prize)] });
    expect(groupTile(g('Quán quân'), 'vi')).toEqual({ text: 'Quán quân English Challenge', period: '2026' });
    expect(groupTile(g('Quán quân'), 'en')).toEqual({ text: 'English Challenge champion', period: '2026' });
    expect(groupTile(g('Giải Nhì'), 'vi')).toEqual({ text: 'English Challenge', period: '2026' });
  });
  it('breaks a list of prizes only between its items', () => {
    expect(bindItems('6 giải Nhì · 2 giải Khuyến khích')).toBe('6\u00a0giải\u00a0Nhì · 2\u00a0giải\u00a0Khuyến\u00a0khích');
    expect(bindItems('2 honourable mentions')).toBe('2\u00a0honourable\u00a0mentions');
    // A longer note may wrap: at 320 px it does not fit on one line.
    expect(bindItems('có bạn đạt 9.0 kỹ năng Đọc')).toBe('có bạn đạt 9.0 kỹ năng Đọc');
  });
  it('opens a sentence with the year or the school year of a total', () => {
    expect(inPeriodVi('2026–2027')).toBe('Năm học 2026–2027');
    expect(inPeriodVi('2026')).toBe('Năm 2026');
  });
  it('gives every exam a title and a short name in both languages', () => {
    for (const exam of EXAMS) for (const lang of ['vi', 'en'] as const) {
      expect(groupTitle(exam, false, lang), exam).toBeTruthy();
      expect(examShort(exam, lang), exam).toBeTruthy();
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

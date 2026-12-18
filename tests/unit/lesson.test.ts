import { describe, expect, it } from 'vitest';
import { settingsSchema } from '../../src/content/schemas';
import { lessonFacts } from '../../src/lib/lesson';

const base = { zalo: '0961704435', phones: ['096 170 44 35'], messenger: 'https://m.me/x', facebook: 'https://facebook.com/x', replyPromise: { vi: 'x' } };

describe('"Một buổi học cụ thể" from settings (critique item 14)', () => {
  it('says nothing while the centre has not filled the fields', () => {
    const s = settingsSchema.parse(base);
    expect(lessonFacts(s, 'vi')).toEqual([]);
    expect(lessonFacts(s, 'en')).toEqual([]);
  });

  it('writes length, break and lessons per week in one line, then the centre’s own lines', () => {
    const s = settingsSchema.parse({
      ...base,
      lesson: { minutes: '90', breakMinutes: '5', perWeek: '2', notes: [{ vi: 'Cuối mỗi tháng có bài kiểm tra ngắn.', en: 'A short test at the end of each month.' }, { vi: 'Chỉ có tiếng Việt.' }] },
    });
    expect(lessonFacts(s, 'vi')).toEqual(['Mỗi buổi 90 phút, nghỉ 5 phút giữa giờ, 2 buổi mỗi tuần.', 'Cuối mỗi tháng có bài kiểm tra ngắn.', 'Chỉ có tiếng Việt.']);
    // English never shows a Vietnamese line.
    expect(lessonFacts(s, 'en')).toEqual(['Each lesson is 90 minutes with a 5-minute break, 2 lessons a week.', 'A short test at the end of each month.']);
  });

  it('shows only the parts that are filled', () => {
    const s = settingsSchema.parse({ ...base, lesson: { perWeek: '2–3' } });
    expect(lessonFacts(s, 'vi')).toEqual(['2–3 buổi mỗi tuần.']);
    expect(lessonFacts(s, 'en')).toEqual(['2–3 lessons a week.']);
  });

  it('accepts a typed hyphen in lessons per week and shows it as an en dash', () => {
    const s = settingsSchema.parse({ ...base, lesson: { perWeek: '2-3' } });
    expect(lessonFacts(s, 'vi')).toEqual(['2–3 buổi mỗi tuần.']);
    expect(lessonFacts(s, 'en')).toEqual(['2–3 lessons a week.']);
  });

  it('says "1 lesson a week" in English for one lesson', () => {
    const s = settingsSchema.parse({ ...base, lesson: { perWeek: '1' } });
    expect(lessonFacts(s, 'en')).toEqual(['1 lesson a week.']);
  });

  it('keeps the break when the lesson length is not filled', () => {
    const s = settingsSchema.parse({ ...base, lesson: { breakMinutes: '5', perWeek: '2' } });
    expect(lessonFacts(s, 'vi')).toEqual(['Nghỉ 5 phút giữa giờ, 2 buổi mỗi tuần.']);
    expect(lessonFacts(s, 'en')).toEqual(['A 5-minute break in each lesson, 2 lessons a week.']);
  });

  it('refuses words in the number fields', () => {
    expect(settingsSchema.safeParse({ ...base, lesson: { minutes: '90 phút' } }).success).toBe(false);
  });
});

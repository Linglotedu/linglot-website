import { describe, expect, it } from 'vitest';
import { settingsSchema } from '../../src/content/schemas';
import { classInfo } from '../../src/lib/class-info';
import { placeInSentence } from '../../src/lib/identity';

const base = { zalo: '0961704435', phones: ['096 170 44 35'], messenger: 'https://m.me/x', facebook: 'https://facebook.com/x', replyPromise: { vi: 'x' } };

describe('class information rows (D-057)', () => {
  it('states the formats, the timetable, both places and missed lessons, from the settings', () => {
    const s = settingsSchema.parse({
      ...base,
      offlineAddress: { vi: 'Số 1 Lê Lợi, Vinh, Nghệ An', en: '1 Lê Lợi Street, Vinh, Nghệ An' },
      lesson: { minutes: '90', perWeek: '2', hours: { vi: 'Thường 14h–22h.', en: 'Usually 2pm–10pm.' } },
      fees: { makeup: { vi: 'Có buổi học bù.', en: 'We arrange a make-up lesson.' } },
    });
    expect(classInfo(s, 'Kèm 1:1.', 'vi')).toEqual([
      { key: 'formats', h: 'Hình thức lớp', lines: ['Kèm 1:1.'] },
      { key: 'timetable', h: 'Lịch học', lines: ['Mỗi buổi 90 phút, 2 buổi mỗi tuần.', 'Thường 14h–22h.'] },
      { key: 'place', h: 'Địa điểm', lines: ['Online qua Zoom hoặc Google Meet.', 'Trực tiếp tại số 1 Lê Lợi, Vinh, Nghệ An.'] },
      { key: 'makeup', h: 'Nghỉ học', lines: ['Có buổi học bù.'] },
    ]);
    expect(classInfo(s, 'One-to-one.', 'en').map((r) => r.lines.at(-1))).toEqual([
      'One-to-one.', 'Usually 2pm–10pm.', 'In person at 1 Lê Lợi Street, Vinh, Nghệ An.', 'We arrange a make-up lesson.',
    ]);
  });

  it('leaves out a row the centre has not filled, and names the city until there is an address', () => {
    const s = settingsSchema.parse(base);
    expect(classInfo(s, 'Kèm 1:1.', 'vi').map((r) => r.key)).toEqual(['formats', 'place']);
    expect(classInfo(s, 'Kèm 1:1.', 'vi')[1].lines[1]).toBe('Trực tiếp tại Vinh, Nghệ An.');
    expect(classInfo(s, 'One-to-one.', 'en')[1].lines[1]).toMatch(/^In person in Vinh/);
  });

  it('writes the address in lower case inside a sentence, and nothing else', () => {
    expect(placeInSentence('Số 137 Đại lộ Lê Nin')).toBe('số 137 Đại lộ Lê Nin');
    expect(placeInSentence('Sông Lam Tower')).toBe('Sông Lam Tower');
    expect(placeInSentence('Vinh, Nghệ An')).toBe('Vinh, Nghệ An');
  });
});

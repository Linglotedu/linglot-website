import { describe, expect, it } from 'vitest';
import { classInfo } from '../../src/lib/class-info';
import { placeInSentence, withAddress } from '../../src/lib/identity';
import { settingsWith } from '../settings';

describe('class information rows (D-057)', () => {
  it('states the formats, the timetable, both places and missed lessons, from the settings', () => {
    const s = settingsWith({
      contact: { vi: { address: 'Số 1 Lê Lợi, Vinh, Nghệ An' }, en: { address: '1 Lê Lợi Street, Vinh, Nghệ An' } },
      classes: {
        vi: { minutes: '90', perWeek: '2', hours: 'Thường 14h–22h.', missed: 'Có buổi học bù.' },
        en: { hours: 'Usually 2pm–10pm.', missed: 'We arrange a make-up lesson.' },
      },
    });
    expect(classInfo(s, 'vi')).toEqual([
      { key: 'formats', h: 'Hình thức lớp', lines: ['Kèm 1:1.'] },
      { key: 'timetable', h: 'Lịch học', lines: ['Mỗi buổi 90 phút, 2 buổi mỗi tuần.', 'Thường 14h–22h.'] },
      { key: 'place', h: 'Địa điểm', lines: ['Online qua Zoom hoặc Google Meet.', 'Trực tiếp tại số 1 Lê Lợi, Vinh, Nghệ An.'] },
      { key: 'makeup', h: 'Nghỉ học', lines: ['Có buổi học bù.'] },
    ]);
    expect(classInfo(s, 'en').map((r) => r.lines.at(-1))).toEqual([
      'One-to-one.', 'Usually 2pm–10pm.', 'In person at 1 Lê Lợi Street, Vinh, Nghệ An.', 'We arrange a make-up lesson.',
    ]);
  });

  it('leaves out a row the centre has not filled, and names the city until there is an address', () => {
    const s = settingsWith();
    expect(classInfo(s, 'vi').map((r) => r.key)).toEqual(['formats', 'place']);
    expect(classInfo(s, 'vi')[1].lines[1]).toBe('Trực tiếp tại Vinh, Nghệ An.');
    expect(classInfo(s, 'en')[1].lines[1]).toMatch(/^In person in Vinh/);
  });

  it('writes the address in lower case inside a sentence, and nothing else', () => {
    expect(placeInSentence('Số 137 Đại lộ Lê Nin')).toBe('số 137 Đại lộ Lê Nin');
    expect(placeInSentence('Sông Lam Tower')).toBe('Sông Lam Tower');
    expect(placeInSentence('Vinh, Nghệ An')).toBe('Vinh, Nghệ An');
  });

  it('puts the address where an editor wrote "[địa chỉ]" or "[address]"', () => {
    const s = settingsWith({ contact: { vi: { address: 'Số 1 Lê Lợi, Vinh, Nghệ An' }, en: { address: '1 Lê Lợi Street, Vinh, Nghệ An' } } });
    expect(withAddress('Học trực tiếp tại [địa chỉ].', s, 'vi')).toBe('Học trực tiếp tại số 1 Lê Lợi, Vinh, Nghệ An.');
    expect(withAddress('Classes at [address].', s, 'en')).toBe('Classes at 1 Lê Lợi Street, Vinh, Nghệ An.');
    // With no address there is only the city: "in Vinh", not "at Vinh".
    expect(withAddress('Classes at [address].', settingsWith(), 'en')).toBe('Classes in Vinh, Nghệ An.');
    expect(withAddress('Học tại [Địa chỉ].', settingsWith(), 'vi')).toBe('Học tại Vinh, Nghệ An.');
    // Either word works in either language.
    expect(withAddress('Classes at [địa chỉ].', s, 'en')).toBe('Classes at 1 Lê Lợi Street, Vinh, Nghệ An.');
    expect(withAddress('Học online.', s, 'vi')).toBe('Học online.');
  });
});

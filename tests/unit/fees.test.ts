import { describe, expect, it } from 'vitest';
import { feeTerms } from '../../src/lib/fees';
import { settingsWith } from '../settings';

describe('the shared fee terms (critique item 10)', () => {
  it('shows no term while the settings are empty', () => {
    expect(feeTerms(settingsWith(), 'vi')).toEqual([]);
    expect(feeTerms(settingsWith({ classes: { vi: { payment: '  ', missed: '' } } }), 'vi')).toEqual([]);
  });

  const s = settingsWith({
    classes: {
      vi: { payment: 'Đóng theo tháng.', missed: 'Con nghỉ có báo trước được học bù.', refund: 'Nghỉ giữa khóa: hoàn phí các buổi chưa học.', free: 'Kiểm tra trình độ.' },
      en: { missed: 'A lesson missed with notice is made up.' },
    },
  });
  it('shows each filled term on its own line', () => {
    expect(feeTerms(s, 'vi')).toEqual([
      { label: 'Đóng học phí', text: 'Đóng theo tháng.' },
      { label: 'Nghỉ học', text: 'Con nghỉ có báo trước được học bù.' },
      { label: 'Hoàn học phí', text: 'Nghỉ giữa khóa: hoàn phí các buổi chưa học.' },
      { label: 'Miễn phí', text: 'Kiểm tra trình độ.' },
    ]);
    // English shows only what is written in English.
    expect(feeTerms(s, 'en')).toEqual([{ label: 'Missed lessons', text: 'A lesson missed with notice is made up.' }]);
  });
  it('leaves out a term the page states elsewhere', () => {
    expect(feeTerms(s, 'vi', ['makeup', 'free']).map((t) => t.label)).toEqual(['Đóng học phí', 'Hoàn học phí']);
  });
});

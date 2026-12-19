import { describe, expect, it } from 'vitest';
import { FEE_INTRO, feeTerms } from '../../src/lib/fees';

describe('the shared fee text (critique item 10)', () => {
  it('opens with what the fee depends on and how to get it, with no figure and no "báo phí"', () => {
    expect(FEE_INTRO.vi).toContain('Linglot gửi học phí cụ thể ngay trong ngày');
    for (const t of Object.values(FEE_INTRO)) {
      expect(t).not.toMatch(/\d/);
      expect(t).not.toMatch(/báo phí|quote/i);
    }
  });

  it('shows no term while the settings are empty', () => {
    expect(feeTerms({ fees: {} }, 'vi')).toEqual([]);
    expect(feeTerms({ fees: { paymentModel: { vi: '  ' }, makeup: { vi: '' } } }, 'vi')).toEqual([]);
  });

  it('shows each filled term, missed lessons and refunds on one line', () => {
    const fees = {
      paymentModel: { vi: 'Đóng theo tháng.' },
      makeup: { vi: 'Con nghỉ có báo trước được học bù.', en: 'A lesson missed with notice is made up.' },
      refund: { vi: 'Nghỉ giữa khóa: hoàn phí các buổi chưa học.' },
    };
    expect(feeTerms({ fees }, 'vi')).toEqual([
      { label: 'Cách đóng học phí', text: 'Đóng theo tháng.' },
      { label: 'Buổi nghỉ và hoàn phí', text: 'Con nghỉ có báo trước được học bù. Nghỉ giữa khóa: hoàn phí các buổi chưa học.' },
    ]);
    // English shows only what is written in English.
    expect(feeTerms({ fees }, 'en')).toEqual([{ label: 'Missed lessons and refunds', text: 'A lesson missed with notice is made up.' }]);
  });

  it('ends a missed-lesson term with a full stop before the refund term (FE3-6)', () => {
    const fees = { makeup: { vi: 'Nghỉ có báo trước được học bù' }, refund: { vi: 'Hoàn phí các buổi chưa học.' } };
    expect(feeTerms({ fees }, 'vi')[0].text).toBe('Nghỉ có báo trước được học bù. Hoàn phí các buổi chưa học.');
  });
});

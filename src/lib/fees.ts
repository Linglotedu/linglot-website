/**
 * How fees are explained, in one place (spec §8.6, critique item 10). Every block that talks
 * about fees (the fee explainer on the programme pages and /lich-hoc, and the home "Trước khi đăng
 * ký" fact) opens with `FEE_INTRO`, then lists the fee terms the centre has filled in under
 * `settings.fees`. The FAQ fee answer is content: it starts the same way today, but the centre may
 * reword it. An empty term is not shown; English shows only terms written in English. No figures, ever.
 */
import type { Lang } from '../i18n/routes';

type Text = { vi: string; en?: string };
export interface FeeSettings {
  fees: { paymentModel?: Text; makeup?: Text; refund?: Text; neverCharged?: Text };
}

export const FEE_INTRO = {
  vi: 'Học phí tùy chương trình, số buổi mỗi tuần và học online hay trực tiếp. Bố mẹ nhắn Zalo, Linglot gửi học phí cụ thể ngay trong ngày.',
  en: 'The fee depends on the programme, the number of lessons a week and whether your child studies online or in person. Message us on Zalo and we will send you the exact fee the same day.',
} as const;

/** The level check and the one trial lesson are free (D-053). */
export const FEE_FREE_CHECK = {
  vi: 'Kiểm tra trình độ và một buổi học thử không mất phí.',
  en: 'The level check and one trial lesson are free.',
} as const;

export interface FeeTerm {
  label: string;
  text: string;
}

/** Up to three lines: how fees are paid; missed lessons and refunds; what is never charged extra. */
export function feeTerms(s: FeeSettings, lang: Lang): FeeTerm[] {
  const vi = lang === 'vi';
  const pick = (x?: Text) => ((vi ? x?.vi : x?.en) ?? '').trim();
  const lines: FeeTerm[] = [
    { label: vi ? 'Cách đóng học phí' : 'How fees are paid', text: pick(s.fees.paymentModel) },
    {
      label: vi ? 'Buổi nghỉ và hoàn phí' : 'Missed lessons and refunds',
      text: [pick(s.fees.makeup), pick(s.fees.refund)].filter(Boolean).map((x, i, a) => (i < a.length - 1 && !/[.!?…]$/.test(x) ? `${x}.` : x)).join(' '),
    },
    { label: vi ? 'Không thu thêm' : 'Never charged extra', text: pick(s.fees.neverCharged) },
  ];
  return lines.filter((x) => x.text);
}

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
  vi: 'Học phí tùy chương trình, số buổi mỗi tuần và học online hay trực tiếp. Nhắn Zalo, Linglot gửi học phí trong ngày.',
  en: 'Fees depend on the programme, lessons a week, and online or in person. Message us on Zalo and we will tell you the fee the same day.',
} as const;

/** The level check and the one trial lesson are free (D-053). */
export const FEE_FREE_CHECK = {
  vi: 'Kiểm tra trình độ và một buổi học thử miễn phí.',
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
    { label: vi ? 'Cách đóng' : 'Payment', text: pick(s.fees.paymentModel) },
    {
      label: vi ? 'Nghỉ học, hoàn phí' : 'Missed lessons and refunds',
      text: [pick(s.fees.makeup), pick(s.fees.refund)].filter(Boolean).map((x, i, a) => (i < a.length - 1 && !/[.!?…]$/.test(x) ? `${x}.` : x)).join(' '),
    },
    { label: vi ? 'Miễn phí' : 'Free', text: pick(s.fees.neverCharged) },
  ];
  return lines.filter((x) => x.text);
}

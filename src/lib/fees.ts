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
  vi: 'Tùy chương trình, số buổi mỗi tuần và học online hay trực tiếp. Nhắn Zalo, Linglot gửi học phí trong ngày.',
  en: 'Fees depend on the programme, lessons per week, and online or in person. Message us on Zalo and we will send the fee the same day.',
} as const;

export interface FeeTerm {
  label: string;
  text: string;
}

export type FeeTermKey = 'payment' | 'makeup' | 'refund' | 'free';

/**
 * Up to four lines: how fees are paid; missed lessons; refunds; what is free. `omit` leaves out
 * lines the page already states elsewhere (the level check block says what is free, the FAQ page
 * has its own missed-lesson question), so no page says a fact twice.
 */
export function feeTerms(s: FeeSettings, lang: Lang, omit: FeeTermKey[] = []): FeeTerm[] {
  const vi = lang === 'vi';
  const pick = (x?: Text) => ((vi ? x?.vi : x?.en) ?? '').trim();
  const lines = [
    { key: 'payment' as const, label: vi ? 'Đóng phí' : 'Payment', text: pick(s.fees.paymentModel) },
    { key: 'makeup' as const, label: vi ? 'Nghỉ học' : 'Missed lessons', text: pick(s.fees.makeup) },
    { key: 'refund' as const, label: vi ? 'Hoàn phí' : 'Refunds', text: pick(s.fees.refund) },
    { key: 'free' as const, label: vi ? 'Miễn phí' : 'Free', text: pick(s.fees.neverCharged) },
  ];
  return lines.filter((x) => x.text && !omit.includes(x.key)).map(({ label, text }) => ({ label, text }));
}

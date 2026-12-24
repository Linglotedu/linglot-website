/**
 * How fees are explained, in one place (spec §8.6, critique item 10). Every block that talks
 * about fees (the fee explainer on the programme pages and /lich-hoc, and the home "Học phí" cell)
 * opens with `FEE_INTRO`, then lists the fee terms the centre has filled in under `settings.fees`.
 * What a fee depends on follows the centre's own table: the programme and the class format (D-057).
 * The FAQ fee answer is content: it starts the same way today, but the centre may reword it. An
 * empty term is not shown; English shows only terms written in English. No figures, ever.
 */
import type { Lang } from '../i18n/routes';

type Text = { vi: string; en?: string };
export interface FeeSettings {
  fees: { paymentModel?: Text; makeup?: Text; refund?: Text; neverCharged?: Text };
}

export const FEE_INTRO = {
  vi: 'Học phí tính theo chương trình và hình thức lớp. Bố mẹ nhắn Zalo, Linglot gửi thông tin học phí trong ngày.',
  en: 'Fees depend on the programme and class size. Message us on Zalo and we will send you the details the same day.',
} as const;

export interface FeeTerm {
  label: string;
  text: string;
}

export type FeeTermKey = 'payment' | 'makeup' | 'refund' | 'free';

/**
 * Up to four lines: how fees are paid; missed lessons; refunds; what is free. `omit` leaves out
 * lines the page already states elsewhere (the placement-test block says what is free, the class
 * facts say what happens to a missed lesson), so no page says a fact twice.
 */
export function feeTerms(s: FeeSettings, lang: Lang, omit: FeeTermKey[] = []): FeeTerm[] {
  const vi = lang === 'vi';
  const pick = (x?: Text) => ((vi ? x?.vi : x?.en) ?? '').trim();
  const lines = [
    { key: 'payment' as const, label: vi ? 'Đóng học phí' : 'Payment', text: pick(s.fees.paymentModel) },
    { key: 'makeup' as const, label: vi ? 'Nghỉ học' : 'Missed lessons', text: pick(s.fees.makeup) },
    { key: 'refund' as const, label: vi ? 'Hoàn học phí' : 'Refunds', text: pick(s.fees.refund) },
    { key: 'free' as const, label: vi ? 'Miễn phí' : 'Free', text: pick(s.fees.neverCharged) },
  ];
  return lines.filter((x) => x.text && !omit.includes(x.key)).map(({ label, text }) => ({ label, text }));
}

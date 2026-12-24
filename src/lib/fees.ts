/**
 * The fee terms the centre has filled in under "Lịch học và học phí", in one place (spec §8.6,
 * critique item 10). Every block that talks about fees (the fee explainer on the programme pages and
 * /lich-hoc, and the home "Học phí" cell) opens with `settings.fees.intro`, then lists these. The FAQ
 * fee answer is a question of its own, which the centre may word as it likes. An empty term is not
 * shown; English shows only terms written in English. No figures, ever.
 */
import type { Settings } from '../content/settings';
import type { Lang } from '../i18n/routes';

export interface FeeTerm {
  label: string;
  text: string;
}

export type FeeTermKey = 'payment' | 'makeup' | 'refund' | 'free';

const LABELS: Record<FeeTermKey, Record<Lang, string>> = {
  payment: { vi: 'Đóng học phí', en: 'Payment' },
  makeup: { vi: 'Nghỉ học', en: 'Missed lessons' },
  refund: { vi: 'Hoàn học phí', en: 'Refunds' },
  free: { vi: 'Miễn phí', en: 'Free' },
};

/**
 * Up to four lines: how fees are paid; missed lessons; refunds; what is free. `omit` leaves out
 * lines the page already states elsewhere (the placement-test block says what is free, the class
 * facts say what happens to a missed lesson), so no page says a fact twice.
 */
export function feeTerms(s: Pick<Settings, 'fees'>, lang: Lang, omit: FeeTermKey[] = []): FeeTerm[] {
  return (['payment', 'makeup', 'refund', 'free'] as const)
    .filter((k) => s.fees[k][lang] && !omit.includes(k))
    .map((k) => ({ label: LABELS[k][lang], text: s.fees[k][lang] }));
}

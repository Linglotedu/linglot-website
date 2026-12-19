/**
 * Who runs Linglot and where, from the settings (critique items 1, 2, 4, 19). Every value here is
 * empty until the centre fills it in the CMS; callers render a block only when it is filled and
 * fall back to wording that is already true ("Linglot", "TP Vinh, Nghệ An"). Never a placeholder.
 */
import type { Lang } from '../i18n/routes';

type Text = { vi: string; en?: string };
// Every field is optional here: the schema fills defaults for the site, but tests and scripts may
// pass site.yaml as the CMS saved it, with empty optional fields left out (code-2-T1).
interface IdentitySettings {
  founder?: { name?: Partial<Text>; role?: Partial<Text>; voice?: Partial<Text>; repliesOnZalo?: boolean };
  offlineAddress?: Partial<Text> | '';
  company?: { name?: string; taxCode?: string; address?: string; founded?: string };
}

const pick = (x: Partial<Text> | '' | undefined, lang: Lang) => (x ? ((lang === 'en' ? x.en || x.vi : x.vi) ?? '').trim() : '');

/** The city of the in-person classes: true today, shown until the street address is filled. */
export const CITY: Record<Lang, string> = { vi: 'TP Vinh, Nghệ An', en: 'Vinh, Nghệ An' };

/** The founder's name, role and own words, or null while her name is not filled in. */
export function founderOf(s: IdentitySettings, lang: Lang) {
  const name = pick(s.founder?.name, lang);
  if (!name) return null;
  return { name, role: pick(s.founder?.role, lang), voice: pick(s.founder?.voice, lang) };
}

/**
 * The name of the person who replies on Zalo, as written in the middle of a sentence ("cô Hà"),
 * or null when it is not filled in or she does not reply herself.
 */
export function replierOf(s: IdentitySettings, lang: Lang): string | null {
  const f = founderOf(s, lang);
  if (!f || !s.founder?.repliesOnZalo) return null;
  return lang === 'vi' ? f.name.replace(/^(Cô|Thầy|Chị|Anh) /, (m) => m.toLowerCase()) : f.name;
}

/** Where the in-person classes are: the street address when filled, else the city. */
export function inPersonPlace(s: IdentitySettings, lang: Lang): { text: string; street: boolean } {
  // Sentences continue after the address ("tại …; bố mẹ nhắn Zalo"), so drop a final full stop.
  const street = pick(s.offlineAddress, lang)?.replace(/[\s.,;]+$/, '');
  if (!street) return { text: CITY[lang], street: false };
  // Always end with the province; add the city when the address does not name it. Accents and
  // case are ignored, so "Nghe An" in an English address is not doubled (final review FE3-6).
  const plain = street.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd');
  const text = /nghe an/i.test(plain) ? street : /\bvinh\b/i.test(plain) ? `${street}, Nghệ An` : `${street}, ${CITY[lang]}`;
  return { text, street: true };
}

/** A plain Google Maps search link for the street address (no embed), or null without one. */
export function mapsHref(s: IdentitySettings): string | null {
  const p = inPersonPlace(s, 'vi');
  return p.street ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.text)}` : null;
}

/** The legal identity line for the footer: only the parts that are filled in. */
export function companyParts(s: IdentitySettings, lang: Lang): string[] {
  const c = s.company ?? {};
  const vi = lang === 'vi';
  return [
    c.name,
    c.taxCode && `${vi ? 'MST' : 'Tax code'} ${c.taxCode}`,
    c.address,
    c.founded && `${vi ? 'thành lập' : 'founded'} ${c.founded}`,
  ].filter((x): x is string => !!x);
}

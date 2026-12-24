/**
 * Who runs Linglot and where, from the settings (critique items 1, 2, 4, 19). Every value here is
 * empty until the centre fills it in the CMS; callers render a block only when it is filled and
 * fall back to wording that is already true ("Linglot", "Vinh, Nghệ An"). Never a placeholder.
 */
import type { Settings } from '../content/settings';
import type { Lang } from '../i18n/routes';
import { published } from '../content/query';

type IdentitySettings = Pick<Settings, 'founder' | 'offlineAddress' | 'offlineHours' | 'company' | 'email'>;

/** The text in this language, or the Vietnamese one: a name or an address reads the same in both. */
const pick = (x: { vi: string; en: string }, lang: Lang) => x[lang] || x.vi;

/** The city of the in-person classes: true today, shown until the street address is filled. */
export const CITY: Record<Lang, string> = { vi: 'Vinh, Nghệ An', en: 'Vinh, Nghệ An' };

/** The founder's name, role and own words, or null while her name is not filled in. */
export function founderOf(s: Pick<IdentitySettings, 'founder'>, lang: Lang) {
  const name = pick(s.founder.name, lang);
  if (!name) return null;
  return { name, role: pick(s.founder.role, lang), voice: pick(s.founder.voice, lang) };
}

type TeacherRow = { id: string; data: { draft?: boolean } };

/**
 * The founder block and the teacher list of /doi-ngu together (D-038): `profile` is her published
 * teacher profile when `founder.teacher` names one and the founder block is shown; `others` is the
 * list to show as cards, without her when `profile` is set, so she does not appear twice.
 */
export function founderAndTeachers<T extends TeacherRow>(s: Pick<IdentitySettings, 'founder'>, teachers: T[], lang: Lang) {
  const founder = founderOf(s, lang);
  const id = s.founder.teacher;
  const profile = founder && id ? (published(teachers).find((t) => t.id === id) ?? null) : null;
  return { founder, profile, others: profile ? teachers.filter((t) => t.id !== profile.id) : teachers };
}

/**
 * The name of the person who replies on Zalo, as written in the middle of a sentence ("cô Hà"),
 * or null when it is not filled in or she does not reply herself.
 */
export function replierOf(s: Pick<IdentitySettings, 'founder'>, lang: Lang): string | null {
  const f = founderOf(s, lang);
  if (!f || !s.founder.repliesOnZalo) return null;
  return lang === 'vi' ? f.name.replace(/^(Cô|Thầy|Chị|Anh) /, (m) => m.toLowerCase()) : f.name;
}

/** Where the in-person classes are: the street address when filled, else the city. */
export function inPersonPlace(s: Pick<IdentitySettings, 'offlineAddress'>, lang: Lang): { text: string; street: boolean } {
  // Sentences continue after the address ("tại …; bố mẹ nhắn Zalo"), so drop a final full stop.
  const street = pick(s.offlineAddress, lang).replace(/[\s.,;]+$/, '');
  if (!street) return { text: CITY[lang], street: false };
  // Always end with the province; add the city when the address does not name it. Accents and
  // case are ignored, so "Nghe An" in an English address is not doubled (final review FE3-6).
  const plain = street.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd');
  const text = /nghe an/i.test(plain) ? street : /\bvinh\b/i.test(plain) ? `${street}, Nghệ An` : `${street}, ${CITY[lang]}`;
  return { text, street: true };
}

/** The address inside a Vietnamese sentence: "tại số 137 Đại lộ Lê Nin", not "tại Số 137". */
export const placeInSentence = (text: string): string => text.replace(/^Số(?=\s)/, 'số');

/**
 * The about page's first line: "[địa chỉ]" (or "[address]" in English) becomes the address of the
 * in-person classes, so an editor may word the sentence freely and never retypes the address.
 */
export function withAddress(text: string, s: Pick<IdentitySettings, 'offlineAddress'>, lang: Lang): string {
  const place = inPersonPlace(s, lang);
  return lang === 'vi'
    ? text.replace(/\[(?:địa chỉ|address)\]/giu, placeInSentence(place.text))
    : text.replace(/(at )?\[(?:địa chỉ|address)\]/giu, (_, at?: string) => `${at ? (place.street ? 'at ' : 'in ') : ''}${place.text}`);
}

/** A plain Google Maps search link for the street address (no embed), or null without one. */
export function mapsHref(s: Pick<IdentitySettings, 'offlineAddress'>): string | null {
  const p = inPersonPlace(s, 'vi');
  return p.street ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.text)}` : null;
}

/** The legal identity line for the footer: only the parts that are filled in. */
export function companyParts(s: Pick<IdentitySettings, 'company'>, lang: Lang): string[] {
  const c = s.company;
  const vi = lang === 'vi';
  return [
    c.name,
    c.taxCode && `${vi ? 'MST' : 'Tax code'} ${c.taxCode}`,
    c.address,
    c.founded && `${vi ? 'thành lập' : 'founded'} ${c.founded}`,
  ].filter(Boolean);
}

/** Opening hours of the in-person classes, or '' while not filled in (D-044). */
export const offlineHoursOf = (s: Pick<IdentitySettings, 'offlineHours'>, lang: Lang): string => pick(s.offlineHours, lang).replace(/[\s.,;]+$/, '');

/** The identity rows of /thong-tin-phap-ly (Vietnamese only): only the filled ones (D-044). */
export function legalRows(s: Pick<IdentitySettings, 'company' | 'email'>): Array<{ k: string; v: string }> {
  const c = s.company;
  const l = c.licence;
  return [
    { k: 'Tên doanh nghiệp', v: c.name },
    { k: 'Mã số thuế', v: c.taxCode },
    { k: 'Nơi cấp đăng ký kinh doanh', v: c.issuedBy },
    { k: 'Địa chỉ', v: c.address },
    { k: 'Người đại diện', v: c.representative },
    { k: 'Năm thành lập', v: c.founded },
    { k: 'Giấy phép hoạt động giáo dục', v: l.number },
    { k: 'Ngày cấp giấy phép', v: l.date },
    { k: 'Cơ quan cấp giấy phép', v: l.issuedBy },
    { k: 'Email', v: s.email },
  ].filter((x) => x.v);
}

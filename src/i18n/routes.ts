export type Lang = 'vi' | 'en';

export type PageId = (typeof PAGE_IDS)[number];

export const PAGE_IDS = [
  'home', 'online', 'english', 'english-exams', 'ielts', 'maths', 'teachers',
  'results', 'about', 'schedule', 'faq', 'contact', 'privacy', 'legal', 'thanks',
] as const;

export const SITE_ORIGIN = 'https://linglot.vn';

export const routes: Record<PageId, { vi: string; en?: string }> = {
  home: { vi: '/', en: '/en' },
  online: { vi: '/hoc-online', en: '/en/online-classes' },
  english: { vi: '/tieng-anh', en: '/en/english' },
  'english-exams': { vi: '/tieng-anh/thi-chuyen-hsg', en: '/en/english' },
  ielts: { vi: '/tieng-anh/ielts', en: '/en/english' },
  maths: { vi: '/toan', en: '/en/maths' },
  teachers: { vi: '/doi-ngu', en: '/en/teachers' },
  results: { vi: '/thanh-tich', en: '/en/results' },
  about: { vi: '/ve-linglot', en: '/en/about' },
  schedule: { vi: '/lich-hoc' },
  faq: { vi: '/hoi-dap' },
  contact: { vi: '/lien-he', en: '/en/contact' },
  privacy: { vi: '/chinh-sach-bao-mat', en: '/en/privacy' },
  legal: { vi: '/thong-tin-phap-ly' },
  thanks: { vi: '/cam-on', en: '/en/thank-you' },
};

// Pages whose English path is only a nearby page, not a true translation.
const noTrueEnglish: PageId[] = ['english-exams', 'ielts', 'schedule', 'faq', 'legal'];

const home = (lang: Lang) => (lang === 'vi' ? routes.home.vi : routes.home.en!);

export function teacherPath(slug: string, lang: Lang): string {
  return lang === 'vi' ? `/doi-ngu/${slug}` : `/en/teachers/${slug}`;
}

/** Path of the page in the other language; falls back to that language's home. */
export function alternate(id: PageId, lang: Lang): string {
  const r = routes[id];
  if (lang === 'vi') return r.en ?? home('en');
  return r.vi ?? home('vi');
}

export function hreflangs(id: PageId): Array<{ hreflang: 'vi' | 'en' | 'x-default'; href: string }> {
  const r = routes[id];
  if (noTrueEnglish.includes(id) || !r.en) return [];
  const abs = (p: string) => SITE_ORIGIN + p;
  return [
    { hreflang: 'vi', href: abs(r.vi) },
    { hreflang: 'en', href: abs(r.en) },
    { hreflang: 'x-default', href: abs(r.vi) },
  ];
}

/** hreflang set for a sub-page that is a true translation, e.g. a teacher profile (final review FE-4). */
export function pairHreflangs(pair: { vi: string; en: string }): ReturnType<typeof hreflangs> {
  const abs = (p: string) => SITE_ORIGIN + p;
  return [
    { hreflang: 'vi', href: abs(pair.vi) },
    { hreflang: 'en', href: abs(pair.en) },
    { hreflang: 'x-default', href: abs(pair.vi) },
  ];
}

/** The page's path in this language, or the Vietnamese page when it has no English version. */
export function pagePath(id: PageId, lang: Lang): string {
  return (lang === 'en' ? routes[id].en : undefined) ?? routes[id].vi;
}

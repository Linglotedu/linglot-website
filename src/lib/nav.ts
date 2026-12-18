/**
 * The main navigation (spec §6, critique item 11): Chương trình (Tiếng Anh, Toán, Học online) ·
 * Giáo viên · Thành tích · Lịch học & đăng ký · Liên hệ. A page with no English version links to
 * the Vietnamese page from the English site, marked `viOnly` so the link says so.
 */
import { routes, type Lang, type PageId } from '../i18n/routes';
import { t, type UiKey } from '../i18n/ui';

export interface NavLink {
  label: string;
  href: string;
  current: boolean;
  viOnly: boolean;
}
export interface NavGroup {
  label: string;
  current: boolean;
  items: NavLink[];
}

const link = (lang: Lang, pageId: PageId, id: PageId, key: UiKey, also: PageId[] = []): NavLink => ({
  label: t(lang, key),
  href: (lang === 'en' ? routes[id].en : undefined) ?? routes[id].vi,
  current: id === pageId || also.includes(pageId),
  viOnly: lang === 'en' && !routes[id].en,
});

export function mainNav(lang: Lang, pageId: PageId): Array<NavLink | NavGroup> {
  const items = [
    link(lang, pageId, 'english', 'nav.english', ['english-exams', 'ielts']),
    link(lang, pageId, 'maths', 'nav.maths'),
    link(lang, pageId, 'online', 'nav.online'),
  ];
  return [
    { label: t(lang, 'nav.programmes'), current: items.some((i) => i.current), items },
    link(lang, pageId, 'teachers', 'nav.teachers'),
    link(lang, pageId, 'results', 'nav.results'),
    link(lang, pageId, 'schedule', 'nav.schedule'),
    link(lang, pageId, 'contact', 'nav.contact'),
  ];
}

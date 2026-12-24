/**
 * The main navigation (spec §6, critique item 11): Chương trình (Tiếng Anh, Toán, Học online) ·
 * Giới thiệu · Thành tích nổi bật · Lịch học & đăng ký · Liên hệ. "Giáo viên" takes the place of
 * "Giới thiệu" once a teacher's profile is published (D-057): until then that page has no one to
 * show, and the footer still links it. The English menu lists only pages written in English, so it
 * has no "Lịch học và đăng ký": the class information and the form are on the English home page.
 */
import { routes, type Lang, type PageId } from '../i18n/routes';
import { t, type UiKey } from '../i18n/ui';

export interface NavLink {
  label: string;
  href: string;
  current: boolean;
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
});

export function mainNav(lang: Lang, pageId: PageId, hasTeachers = false): Array<NavLink | NavGroup> {
  const items = [
    link(lang, pageId, 'english', 'nav.english', ['english-exams', 'ielts']),
    link(lang, pageId, 'maths', 'nav.maths'),
    link(lang, pageId, 'online', 'nav.online'),
  ];
  return [
    { label: t(lang, 'nav.programmes'), current: items.some((i) => i.current), items },
    hasTeachers ? link(lang, pageId, 'teachers', 'nav.teachers') : link(lang, pageId, 'about', 'nav.about'),
    link(lang, pageId, 'results', 'nav.results'),
    ...(lang === 'vi' || routes.schedule.en ? [link(lang, pageId, 'schedule', 'nav.schedule')] : []),
    link(lang, pageId, 'contact', 'nav.contact'),
  ];
}

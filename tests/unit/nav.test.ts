import { describe, expect, it } from 'vitest';
import { mainNav } from '../../src/lib/nav';
import { PAGE_IDS, routes } from '../../src/i18n/routes';

const label = (x: ReturnType<typeof mainNav>[number]) => x.label;

describe('main navigation (spec §6, critique item 11)', () => {
  it('has the five §6 items, with Chương trình holding Tiếng Anh, Toán and Học online', () => {
    const nav = mainNav('vi', 'home');
    expect(nav.map(label)).toEqual(['Chương trình', 'Giới thiệu', 'Thành tích nổi bật', 'Lịch học và đăng ký', 'Liên hệ']);
    const group = nav[0];
    expect('items' in group && group.items.map((i) => i.label)).toEqual(['Tiếng Anh', 'Toán', 'Học online']);
  });

  it('lists only pages written in English on the English site, so no link leads to a Vietnamese page (D-057)', () => {
    const nav = mainNav('en', 'home');
    expect(nav.map(label)).toEqual(['Programmes', 'About us', 'Results', 'Contact']);
    for (const x of nav) for (const l of 'items' in x ? x.items : [x]) expect(l.href, l.label).toMatch(/^\/en\//);
  });

  it('lists the teachers in place of "Giới thiệu" once a profile is published (D-057)', () => {
    expect(mainNav('vi', 'home', true).map(label)).toEqual(['Chương trình', 'Giáo viên', 'Thành tích nổi bật', 'Lịch học và đăng ký', 'Liên hệ']);
    expect(mainNav('en', 'home', true).map(label)[1]).toBe('Teachers');
  });

  it('marks the group current on any programme page, including the English sub-pages', () => {
    for (const id of ['english', 'english-exams', 'ielts', 'maths', 'online'] as const) expect(mainNav('vi', id)[0].current, id).toBe(true);
    expect(mainNav('vi', 'results')[0].current).toBe(false);
    expect(mainNav('vi', 'results')[2].current).toBe(true);
  });

  it('links only to paths in the route map', () => {
    const known = new Set(PAGE_IDS.flatMap((id) => [routes[id].vi, routes[id].en].filter(Boolean)));
    for (const lang of ['vi', 'en'] as const) {
      for (const x of mainNav(lang, 'home')) {
        for (const l of 'items' in x ? x.items : [x]) expect(known.has(l.href), l.href).toBe(true);
      }
    }
  });
});

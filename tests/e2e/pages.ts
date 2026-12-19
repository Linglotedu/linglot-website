import { expect, type Page } from '@playwright/test';
import { routes, type Lang, type PageId } from '../../src/i18n/routes';

export interface PageRef {
  id: PageId;
  lang: Lang;
  path: string;
}

/** Every page in the route map, once per real path (English paths shared by several ids count once). */
export const PAGES: PageRef[] = (() => {
  const seen = new Set<string>();
  const out: PageRef[] = [];
  for (const [id, r] of Object.entries(routes) as Array<[PageId, { vi: string; en?: string }]>) {
    for (const lang of ['vi', 'en'] as const) {
      const path = r[lang];
      if (!path || seen.has(path)) continue;
      seen.add(path);
      out.push({ id, lang, path });
    }
  }
  return out;
})();

/** Opens a page and fails unless it answered 200, so a broken route can never pass as its 404 page. */
export async function open(page: Page, path: string, opts?: Parameters<Page['goto']>[1]) {
  const res = await page.goto(path, opts);
  expect(res?.status(), path).toBe(200);
  return res;
}

import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { hreflangs, pairHreflangs, PAGE_IDS, routes, teacherPath } from './src/i18n/routes.ts';

/**
 * Sitemap alternates from the route map, the same pairs as each page's hreflang tags (spec §9,
 * final review SPEC-5). The integration's own i18n option pairs only identical paths (/ and /en).
 */
function alternatesFor(url) {
  const path = new URL(url).pathname.replace(/\/$/, '') || '/';
  for (const id of PAGE_IDS) {
    // Pages whose English path is only a nearby page (hreflangs is empty) get none.
    if ((routes[id].vi === path || routes[id].en === path) && hreflangs(id).length) return hreflangs(id);
  }
  const t = path.match(/^\/(?:doi-ngu|en\/teachers)\/([^/]+)$/);
  if (t) return pairHreflangs({ vi: teacherPath(t[1], 'vi'), en: teacherPath(t[1], 'en') });
  return [];
}

export default defineConfig({
  site: 'https://linglot.vn',
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file' },
  i18n: {
    locales: ['vi', 'en'],
    defaultLocale: 'vi',
    routing: { prefixDefaultLocale: false },
  },
  // The browser floor (D-033): Safari 15.4 (the first with `:has()`, used for layout) and Chrome 100.
  // An explicit CSS target keeps `@media (min-width: …)`; the default target rewrites it into range
  // syntax that Safari before 16.4, and the in-app browsers on iPhones stuck on iOS 15, drop whole
  // (final review FE4-1).
  vite: {
    build: { cssTarget: ['safari15.4', 'ios15.4', 'chrome100', 'firefox100', 'edge100'] },
  },
  integrations: [
    sitemap({
      serialize(item) {
        const links = alternatesFor(item.url).map((a) => ({ lang: a.hreflang, url: a.href }));
        return links.length ? { ...item, links } : item;
      },
      // Thank-you pages are not for search.
      filter: (page) => !/\/(cam-on|en\/thank-you)$/.test(page),
    }),
  ],
});

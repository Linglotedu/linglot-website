import { defineMiddleware } from 'astro:middleware';
import { bindHeadings } from './lib/nbsp';

/**
 * Runs at build time for every page: keeps Vietnamese two-syllable words together in headings
 * (src/lib/nbsp.ts, critique item 17). Other responses (the vCard) pass through untouched.
 */
export const onRequest = defineMiddleware(async (_ctx, next) => {
  const res = await next();
  if (!res.headers.get('content-type')?.includes('text/html')) return res;
  const html = bindHeadings(await res.text());
  return new Response(html, { status: res.status, statusText: res.statusText, headers: res.headers });
});

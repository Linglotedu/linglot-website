/** /linglot.vcf: the "Lưu số Linglot" contact card on the thank-you pages (src/lib/vcard.ts). */
import type { APIRoute } from 'astro';
import { getSettings } from '../lib/settings';
import { buildVcard } from '../lib/vcard';

export const GET: APIRoute = async ({ site }) => {
  const s = await getSettings();
  return new Response(buildVcard(s, site?.href ?? 'https://linglot.vn/'), {
    headers: { 'Content-Type': 'text/vcard; charset=utf-8' },
  });
};

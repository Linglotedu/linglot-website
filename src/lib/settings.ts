import { getEntry } from 'astro:content';

let warned = false;

/** The site settings entry (contacts, company, reply promise). */
export async function getSettings() {
  const entry = await getEntry('settings', 'site');
  if (!entry) throw new Error('src/content/settings/site.yaml is missing');
  const { company, email } = entry.data;
  if (!warned && (!company.name || !company.taxCode || !company.address || !email)) {
    warned = true;
    // Not an error: the site may go live first. It must not be promoted until these are filled
    // (spec §13.7; docs/huong-dan/trien-khai.md, step 11).
    console.warn('settings: the legal name, tax code, registered address or email is still empty (spec §13.7)');
  }
  return entry.data;
}

import { getEntry } from 'astro:content';

/** The site settings entry (contacts, company, reply promise). */
export async function getSettings() {
  const entry = await getEntry('settings', 'site');
  if (!entry) throw new Error('src/content/settings/site.yaml is missing');
  return entry.data;
}

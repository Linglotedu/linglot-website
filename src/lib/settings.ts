import { readContent } from '../content/files';
import { settingsFrom } from '../content/settings';

const settings = settingsFrom({
  contact: readContent('settings/contact'),
  classes: readContent('settings/classes'),
  company: readContent('settings/company'),
});

let warned = false;

/** The site settings: contacts, how classes and fees work, the company. */
export function getSettings() {
  const { company, email } = settings;
  if (!warned && (!company.name || !company.taxCode || !company.address || !email)) {
    warned = true;
    // Not an error: the site may go live first. It must not be promoted until these are filled
    // (spec §13.7; docs/huong-dan/trien-khai.md, step 11).
    console.warn('settings: the legal name, tax code, registered address or email is still empty (spec §13.7)');
  }
  return settings;
}

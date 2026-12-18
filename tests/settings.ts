/**
 * The site settings as the site itself sees them: src/content/settings/site.yaml read through
 * `settingsSchema`, so fields the CMS leaves out on save get the same defaults the build gives
 * them. Tests that need the settings use this, never a raw yaml parse (code-2-T1).
 */
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { settingsSchema } from '../src/content/schemas';

export const loadSettings = () => settingsSchema.parse(parse(readFileSync('src/content/settings/site.yaml', 'utf8')));

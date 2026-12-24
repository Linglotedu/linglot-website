/**
 * The content files that are not lists of entries: the texts of each page (pages/) and the settings
 * (settings/). Results, teachers, parents' words and questions are Astro collections instead
 * (src/content.config.ts). Read as text and parsed here, so the site build and the tests get the same.
 */
import { parse } from 'yaml';

const files = import.meta.glob<string>(['./pages/*.yaml', './settings/*.yaml'], { query: '?raw', import: 'default', eager: true });

/** The data of one file, by its path without the extension: "pages/home", "settings/contact". */
export function readContent(name: string): unknown {
  const text = files[`./${name}.yaml`];
  if (text === undefined) throw new Error(`src/content/${name}.yaml is missing`);
  return parse(text);
}

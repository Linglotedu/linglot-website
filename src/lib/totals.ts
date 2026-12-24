import { getCollection } from 'astro:content';
import { readContent } from '../content/files';
import { totalsSchema } from '../content/schemas';
import { statsFrom, totalFor, type TotalKey } from '../content/totals';

const totals = totalsSchema.parse(readContent('settings/totals'));

/** The stats strip items: the totals and scores the centre announced (src/content/totals.ts). */
export async function getStats() {
  return statsFrom(totals, (await getCollection('results')).map((e) => e.data));
}

/** The announced total of one exam, for a sentence. */
export async function getTotal(exam: TotalKey) {
  return totalFor(await getStats(), exam);
}

/** The announced total over a group of results: for provincial prizes only, of the group's school year. */
export async function totalOf(group: { exam: string; year: string; provincial: boolean }) {
  return group.provincial ? totalFor(await getStats(), group.exam, group.year) : undefined;
}

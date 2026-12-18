import { getCollection, getEntry } from 'astro:content';
import { published } from '../content/query';
import { computeTotals, type Totals } from '../content/totals';

/** Totals counted from the published results (see src/content/totals.ts). */
export async function getTotals(): Promise<Totals> {
  const results = published(await getCollection('results')).map((r) => r.data);
  const stats = (await getEntry('stats', 'stats'))?.data.items ?? [];
  return computeTotals(results, stats);
}

/** The stats strip items, for texts that describe the share card drawn from them. */
export async function getStats() {
  return (await getEntry('stats', 'stats'))?.data.items ?? [];
}

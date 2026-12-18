type Row<D> = { data: D };

/** Keeps only entries that may be shown: not a draft, and for results, with consent. */
export function published<T extends Row<{ draft?: boolean; consent?: boolean }>>(entries: T[]): T[] {
  return entries.filter((e) => e.data.draft !== true && e.data.consent !== false);
}

type Row<D> = { data: D };

/** Keeps only entries that may be shown: not a draft, and for results, with consent. */
export function published<T extends Row<{ draft?: boolean; consent?: boolean }>>(entries: T[]): T[] {
  return entries.filter((e) => e.data.draft !== true && e.data.consent !== false);
}

type Rankable = { featured?: boolean; exam: string; prize?: string; overall?: string; date: string };

const PRIZE_RANK: Record<string, number> = { 'giải nhất': 4, 'giải nhì': 3, 'giải ba': 2, 'giải khuyến khích': 1 };
const EXAM_ORDER = ['ielts', 'hsg-anh', 'hsg-toan', 'chuyen', 'cambridge', 'other'];

/** Order for the results wall: featured first, then by exam, then by score or prize rank, then most recent. */
export function byRank(a: Rankable, b: Rankable): number {
  const score = (r: Rankable) => (r.overall ? Number(r.overall) : PRIZE_RANK[(r.prize ?? '').toLowerCase()] ?? 0);
  return (
    Number(!!b.featured) - Number(!!a.featured) ||
    EXAM_ORDER.indexOf(a.exam) - EXAM_ORDER.indexOf(b.exam) ||
    score(b) - score(a) ||
    b.date.localeCompare(a.date)
  );
}

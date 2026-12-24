import { EXAMS, levelRank } from '../lib/results';

type Row<D> = { data: D };

/** Keeps only entries that may be shown: not a draft, and for results, with consent. */
export function published<T extends Row<{ draft?: boolean; consent?: boolean }>>(entries: T[]): T[] {
  return entries.filter((e) => e.data.draft !== true && e.data.consent !== false);
}

type Rankable = { featured?: boolean; exam: string; prize?: string; overall?: string; date: string; label?: { vi: string } };

const PRIZE_RANK: Record<string, number> = { 'quán quân': 5, 'giải nhất': 4, 'giải nhì': 3, 'giải ba': 2, 'giải khuyến khích': 1 };

type Scores = { L: number; R: number; W: number; S: number };
type Pickable = Rankable & { school?: string; scores?: Scores };
type Entry<D> = { id: string; data: D };

// Cambridge has no score here: a higher level (C1 before B1) takes the place of one.
const scoreOf = (r: Rankable) => (r.overall ? Number(r.overall) : PRIZE_RANK[(r.prize ?? '').toLowerCase()] ?? levelRank(r));
const topSkill = (r: Pickable) => (r.scores ? Math.max(r.scores.L, r.scores.R, r.scores.W, r.scores.S) : 0);

/**
 * Order inside one exam for the home and programme walls: results marked "featured" in the CMS
 * first, then prize or overall score, then the highest single skill (an 8.0 with Reading 9.0
 * before an 8.0 with 8.5), then most recent, then file name so the build is stable.
 */
function inExam<D extends Pickable>(a: Entry<D>, b: Entry<D>): number {
  return (
    Number(!!b.data.featured) - Number(!!a.data.featured) ||
    scoreOf(b.data) - scoreOf(a.data) ||
    topSkill(b.data) - topSkill(a.data) ||
    b.data.date.localeCompare(a.data.date) ||
    a.id.localeCompare(b.id)
  );
}

/** Within one prize or score, take students from a school not yet shown before a second one from the same school. */
function spreadSchools<D extends Pickable>(list: Entry<D>[]): Entry<D>[] {
  const rest = [...list];
  const out: Entry<D>[] = [];
  const used = new Set<string>();
  while (rest.length) {
    const tier = scoreOf(rest[0].data);
    let i = rest.findIndex((e) => scoreOf(e.data) === tier && (!e.data.school || !used.has(e.data.school)));
    if (i < 0) i = 0;
    const [e] = rest.splice(i, 1);
    out.push(e);
    if (e.data.school) used.add(e.data.school);
  }
  return out;
}

/** Exam order of the mixed preview: Maths leads (it holds most of the provincial prizes). */
export const PREVIEW_ORDER = ['hsg-toan', 'ielts', 'hsg-anh', 'chuyen', 'english-challenge', 'cambridge', 'other'];

/**
 * The results preview on the home and programme pages (critique item 3): one result from each exam
 * in turn (Maths HSG, IELTS, English HSG, English Challenge, …), so it opens with a Maths prize and no two cards in a
 * row are the same exam while more than one exam has results left.
 */
export function previewResults<D extends Pickable, T extends Entry<D>>(entries: T[], limit = 6): T[] {
  const lists = PREVIEW_ORDER.map((exam) => spreadSchools(entries.filter((e) => e.data.exam === exam).sort(inExam)) as T[]).filter(
    (l) => l.length > 0,
  );
  const out: T[] = [];
  for (let i = 0; out.length < limit && lists.some((l) => l.length > i); i++) {
    for (const l of lists) if (l[i] && out.length < limit) out.push(l[i]);
  }
  return out;
}

/** Group order on the results page: Maths first (critique item 5). */
export const GROUP_ORDER: readonly string[] = EXAMS;
const PRIZE_ORDER = ['Quán quân', 'Giải Nhất', 'Giải Nhì', 'Giải Ba', 'Giải Khuyến khích'];

export interface ResultGroup<T> {
  /** Anchor id: exam and year, with "-khac" for results that are not provincial prizes. */
  id: string;
  exam: string;
  year: string;
  /** Every result in the group is a provincial prize ("cấp tỉnh" in its label). */
  provincial: boolean;
  items: T[];
  /** Prizes in rank order with their counts, e.g. [["Giải Nhì", 6], ["Giải Ba", 4]]. */
  prizes: Array<[string, number]>;
  /** IELTS overall bands, highest first, with their counts. */
  bands: Array<[string, number]>;
}

/**
 * The results page groups (critique item 5): by exam in GROUP_ORDER, then by calendar year (newest
 * first), provincial prizes apart from any other HSG result, each group in wall order.
 */
export function groupResults<D extends Pickable, T extends Entry<D>>(entries: T[]): ResultGroup<T>[] {
  const groups = new Map<string, ResultGroup<T>>();
  for (const e of entries) {
    const year = e.data.date.slice(0, 4);
    const provincial = e.data.exam.startsWith('hsg') && !!e.data.label?.vi.includes('cấp tỉnh');
    const id = `${e.data.exam}-${year}${e.data.exam.startsWith('hsg') && !provincial ? '-khac' : ''}`;
    const g = groups.get(id) ?? { id, exam: e.data.exam, year, provincial, items: [], prizes: [], bands: [] };
    g.items.push(e);
    groups.set(id, g);
  }
  const rank = (x: string) => (GROUP_ORDER.includes(x) ? GROUP_ORDER.indexOf(x) : GROUP_ORDER.length);
  return [...groups.values()]
    .sort((a, b) => rank(a.exam) - rank(b.exam) || b.year.localeCompare(a.year) || Number(b.provincial) - Number(a.provincial))
    .map((g) => {
      // Prize or score, then the best single skill (an 8.0 with Reading 9.0 first), then most recent.
      const items = [...g.items].sort(
        (a, b) => scoreOf(b.data) - scoreOf(a.data) || topSkill(b.data) - topSkill(a.data) || b.data.date.localeCompare(a.data.date) || a.id.localeCompare(b.id),
      );
      const count = (pick: (d: D) => string | undefined, order?: string[]) => {
        const m = new Map<string, number>();
        for (const e of items) {
          const k = pick(e.data);
          if (k) m.set(k, (m.get(k) ?? 0) + 1);
        }
        const keys = [...m.keys()].sort((a, b) => (order ? order.indexOf(a) - order.indexOf(b) : Number(b) - Number(a)));
        return keys.map((k) => [k, m.get(k)!] as [string, number]);
      };
      return { ...g, items, prizes: count((d) => d.prize, PRIZE_ORDER), bands: count((d) => d.overall) };
    });
}

/**
 * Teacher names that may be printed on a result card or roster row: published profiles only, and
 * never a teacher who also teaches at a public school, so no such teacher is shown next to a
 * student's name and school (spec §8.3, D-031, final review SPEC3-1).
 */
export function resultTeacherNames<T extends { id: string; data: { name: string; draft?: boolean; publicSchool?: boolean } }>(
  entries: T[],
): Map<string, string> {
  return new Map(published(entries).filter((e) => !e.data.publicSchool).map((e) => [e.id, e.data.name]));
}

/**
 * "Một buổi học cụ thể" on /hoc-online (critique item 14): lesson length, break and lessons per
 * week, then any line the centre adds (how Maths working is checked, the monthly test…). Every
 * value comes from the settings and is empty until the centre confirms it; the block is shown
 * only when there is at least one line. English shows only lines written in English.
 */
import type { Lang } from '../i18n/routes';

type Text = { vi: string; en?: string };
// Every field is optional: site.yaml as the CMS saved it leaves empty ones out (code-2-T1).
interface LessonSettings {
  lesson?: { minutes?: string; breakMinutes?: string; perWeek?: string; notes?: Text[] };
}

export function lessonFacts(s: LessonSettings, lang: Lang): string[] {
  const { minutes = '', breakMinutes = '', perWeek = '', notes = [] } = s.lesson ?? {};
  const vi = lang === 'vi';
  const parts: string[] = [];
  if (minutes) {
    parts.push(vi ? `Mỗi buổi ${minutes} phút` : `Lessons last ${minutes} minutes`);
    if (breakMinutes) parts[0] += vi ? `, nghỉ ${breakMinutes} phút giữa giờ` : ` with a ${breakMinutes}-minute break`;
  } else if (breakMinutes) {
    parts.push(vi ? `Nghỉ ${breakMinutes} phút giữa giờ` : `A ${breakMinutes}-minute break in each lesson`);
  }
  // Editors may type "2-3" with a hyphen; it is shown with an en dash.
  const week = perWeek.replace('-', '–');
  // After "Lessons last 120 minutes", English does not say "lessons" again: "1–2 a week".
  if (week) parts.push(vi ? `${week} buổi mỗi tuần` : minutes ? `${week} a week` : `${week} ${week === '1' ? 'lesson' : 'lessons'} a week`);
  const first = parts.length ? [`${parts.join(', ')}.`] : [];
  const own = notes.map((n) => (vi ? n.vi : n.en ?? '').trim()).filter(Boolean);
  return [...first, ...own];
}

/**
 * How a lesson runs, from the settings: length, break and lessons per week in one sentence, then
 * the usual hours, then any line the centre adds. Every value is empty until the centre confirms
 * it, and an empty one is left out. English shows only lines written in English.
 */
import type { Lang } from '../i18n/routes';

type Text = { vi?: string; en?: string };
// Every field is optional: site.yaml as the CMS saved it leaves empty ones out (code-2-T1).
interface LessonSettings {
  lesson?: { minutes?: string; breakMinutes?: string; perWeek?: string; hours?: Text; notes?: Text[] };
}

/** Lesson length and lessons per week, then the usual hours: every page's timetable lines (D-057). */
export function timetableFacts(s: LessonSettings, lang: Lang): string[] {
  const { minutes = '', breakMinutes = '', perWeek = '', hours } = s.lesson ?? {};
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
  return [parts.length ? `${parts.join(', ')}.` : '', textOf(hours, lang)].filter(Boolean);
}

/** The timetable lines and the centre's own notes, for "Lịch học" on /hoc-online. */
export function lessonFacts(s: LessonSettings, lang: Lang): string[] {
  return [...timetableFacts(s, lang), ...(s.lesson?.notes ?? []).map((n) => textOf(n, lang)).filter(Boolean)];
}

const textOf = (x: Text | undefined, lang: Lang) => ((lang === 'vi' ? x?.vi : x?.en) ?? '').trim();

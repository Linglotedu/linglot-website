/**
 * "Một buổi học cụ thể" on /hoc-online (critique item 14): lesson length, break and lessons per
 * week, then any line the centre adds (how Maths working is checked, the monthly test…). Every
 * value comes from the settings and is empty until the centre confirms it; the block is shown
 * only when there is at least one line. English shows only lines written in English.
 */
import type { Lang } from '../i18n/routes';

type Text = { vi: string; en?: string };
interface LessonSettings {
  lesson: { minutes: string; breakMinutes: string; perWeek: string; notes: Text[] };
}

export function lessonFacts(s: LessonSettings, lang: Lang): string[] {
  const { minutes, breakMinutes, perWeek, notes } = s.lesson;
  const vi = lang === 'vi';
  const parts: string[] = [];
  if (minutes) {
    parts.push(vi ? `Mỗi buổi ${minutes} phút` : `Each lesson is ${minutes} minutes`);
    if (breakMinutes) parts[0] += vi ? `, nghỉ ${breakMinutes} phút giữa giờ` : ` with a ${breakMinutes}-minute break`;
  }
  if (perWeek) parts.push(vi ? `${perWeek} buổi mỗi tuần` : `${perWeek} lessons a week`);
  const first = parts.length ? [`${parts.join(', ')}.`] : [];
  const own = notes.map((n) => (vi ? n.vi : n.en ?? '').trim()).filter(Boolean);
  return [...first, ...own];
}

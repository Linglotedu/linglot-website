/**
 * How Linglot's classes run, as "label: facts" rows (D-057). The programme pages' fact sheet and the
 * home page's cells both read these, so no two pages can disagree. The facts come from the settings
 * (lesson length, times, address, missed lessons) and from src/lib/classes.ts (class formats); a row
 * with nothing to say is left out.
 */
import type { Lang } from '../i18n/routes';
import { inPersonPlace, placeInSentence } from './identity';
import { timetableFacts } from './lesson';

export type InfoKey = 'formats' | 'timetable' | 'place' | 'makeup';
export interface InfoRow {
  key: InfoKey;
  h: string;
  lines: string[];
}

type Text = { vi?: string; en?: string };
type Settings = Parameters<typeof timetableFacts>[0] & Parameters<typeof inPersonPlace>[0] & { fees?: { makeup?: Text } };

export function classInfo(s: Settings, formats: string, lang: Lang): InfoRow[] {
  const vi = lang === 'vi';
  const place = inPersonPlace(s, lang);
  const rows: InfoRow[] = [
    { key: 'formats', h: vi ? 'Hình thức lớp' : 'Class size', lines: [formats] },
    { key: 'timetable', h: vi ? 'Lịch học' : 'Timetable', lines: timetableFacts(s, lang) },
    {
      key: 'place',
      h: vi ? 'Địa điểm' : 'Location',
      lines: vi
        ? ['Online qua Zoom hoặc Google Meet.', `Trực tiếp tại ${placeInSentence(place.text)}.`]
        : ['Online on Zoom or Google Meet.', `In person ${place.street ? 'at' : 'in'} ${place.text}.`],
    },
    { key: 'makeup', h: vi ? 'Nghỉ học' : 'Missed lessons', lines: [(vi ? s.fees?.makeup?.vi : s.fees?.makeup?.en) ?? ''] },
  ];
  return rows.map((r) => ({ ...r, lines: r.lines.map((x) => x.trim()).filter(Boolean) })).filter((r) => r.lines.length > 0);
}

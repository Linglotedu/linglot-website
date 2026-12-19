/**
 * Staff alerts: one email per new lead (and Telegram when both Telegram settings are set), and the
 * morning digest of leads nobody has marked as contacted. Messages are plain text in Vietnamese,
 * because the people reading them run the centre in Vietnamese. Sending uses the send_email
 * binding's message builder, so no MIME is assembled here. Nothing in this file may throw into a
 * request: callers run it under ctx.waitUntil and every failure is caught and logged.
 */
import { t } from '../src/i18n/ui';
import type { Env } from './env';
import { displayPhone } from './phone';
import { SUBJECT_KEYS, type Subject } from './thanks';

export interface LeadRecord {
  id: string;
  created_at: number;
  parent_name: string;
  phone: string;
  grade: number;
  subjects: Subject[];
  note: string;
  lang: 'vi' | 'en';
  page: string;
  page_path: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  in_app: boolean;
  consent_news: boolean;
  suspect_reasons: string[];
}

export interface Message {
  subject: string;
  text: string;
}

/** ms -> "18/12/2026 22:05" in Vietnam time (UTC+7, no daylight saving). */
export function vnTime(ms: number): string {
  const d = new Date(ms + 7 * 3600_000);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
}

/** Free text from the form on one line: line breaks and control characters collapsed, length capped. */
export const oneLine = (s: string, max = 120) =>
  s.replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

/** The parent's note as a quoted block, so nothing in it can pass for a line written by the site. */
export const quoted = (s: string) =>
  s.split(/\r\n|\r|\n|\u2028|\u2029/).map((l) => '> ' + l.replace(/[\u0000-\u001f\u007f]/g, ' ').trimEnd()).join('\n');
const subjectNames = (s: Subject[]) => s.map((x) => t('vi', SUBJECT_KEYS[x])).join(', ');

export function leadAlert(lead: LeadRecord, origin: string, saved: boolean): Message {
  const phone = displayPhone(lead.phone);
  const name = oneLine(lead.parent_name, 80);
  const utm = [lead.utm_source, lead.utm_medium, lead.utm_campaign].map((x) => (x ? oneLine(x, 100) : '-'));
  const suspect = lead.suspect_reasons.length > 0;
  const prefix = (saved ? '' : '[CHƯA LƯU] ') + (suspect ? '[Nghi spam] ' : '');
  const lines = [
    ...(saved
      ? []
      : [
          'LỖI: đăng ký này chưa lưu được vào hệ thống, nó chỉ có trong email này.',
          'Hãy liên hệ phụ huynh và ghi lại thông tin. (Not saved to the database.)',
          '',
        ]),
    suspect ? `Nghi spam: ${lead.suspect_reasons.join('; ')}. Vẫn nên kiểm tra số điện thoại.` : '',
    `Phụ huynh: ${name}`,
    `Số điện thoại / Zalo: ${phone}`,
    `  Gọi: tel:+84${lead.phone.slice(1)}`,
    `  Zalo: https://zalo.me/${lead.phone}`,
    `Lớp: Lớp ${lead.grade}`,
    `Muốn học: ${lead.subjects.length ? subjectNames(lead.subjects) : '(chưa chọn)'}`,
    ...(lead.note ? ['Ghi chú của phụ huynh (nguyên văn):', quoted(lead.note)] : ['Ghi chú: (không có)']),
    `Nhận tin khai giảng qua Zalo: ${lead.consent_news ? 'Có' : 'Không'}`,
    '',
    `Gửi từ: form "${oneLine(lead.page, 60)}"${lead.page_path ? ` trên trang ${oneLine(lead.page_path, 200)}` : ''}, bản ${lead.lang === 'en' ? 'tiếng Anh' : 'tiếng Việt'}`,
    `Trình duyệt trong Facebook/Zalo: ${lead.in_app ? 'Có' : 'Không'}`,
    lead.utm_source || lead.utm_medium || lead.utm_campaign
      ? `UTM: ${utm.join(' / ')}`
      : '',
    `Lúc: ${vnTime(lead.created_at)} (giờ Việt Nam)`,
    '',
    `Xem và cập nhật trạng thái: ${origin}/staff/leads`,
  ];
  return {
    subject: oneLine(`${prefix}Đăng ký mới: ${name}, lớp ${lead.grade}, ${phone}`, 160),
    text: lines.filter((l, i, a) => l !== '' || (i > 0 && a[i - 1] !== '')).join('\n'),
  };
}

export interface DigestRow {
  created_at: number;
  parent_name: string;
  phone: string;
  grade: number;
  subjects: string;
  suspect: number;
}

export function digest(rows: DigestRow[], origin: string): Message {
  const shown = rows.slice(0, 100);
  const lines = shown.map((r) => {
    const subj = r.subjects ? subjectNames(r.subjects.split(',').filter((s): s is Subject => s in SUBJECT_KEYS)) : '';
    return [
      `- ${vnTime(r.created_at)} · ${oneLine(r.parent_name, 80)} · ${displayPhone(r.phone)} · lớp ${r.grade}${subj ? ` · ${subj}` : ''}${r.suspect ? ' · [nghi spam]' : ''}`,
      `  Zalo: https://zalo.me/${r.phone}`,
    ].join('\n');
  });
  return {
    subject: `Còn ${rows.length} đăng ký chưa liên hệ (đã quá 12 giờ)`,
    text: [
      `Các đăng ký dưới đây vẫn ở trạng thái "mới" sau hơn 12 giờ:`,
      '',
      ...lines,
      ...(rows.length > shown.length ? [`… và ${rows.length - shown.length} đăng ký khác.`] : []),
      '',
      `Gọi hoặc nhắn Zalo rồi đánh dấu "đã liên hệ" tại: ${origin}/staff/leads`,
    ].join('\n'),
  };
}

export interface WeekCounts {
  /** Leads that came in during the 7 days before the run, suspect ones included. */
  total: number;
  suspect: number;
  /** Leads still "new" (nobody marked them as contacted), of any age, suspect ones included: "tổng cộng" in the subject. */
  open: number;
}

/**
 * The Monday heartbeat (D-041): counts only, no names or numbers, sent even when every count is
 * zero, so a week without it tells the staff that alert emails have stopped arriving.
 */
export function weekly(c: WeekCounts, origin: string, now: number): Message {
  return {
    subject: `Tuần qua: ${c.total} đăng ký mới (${c.suspect} nghi spam), tổng cộng ${c.open} chưa liên hệ`,
    text: [
      `Website linglot.vn, 7 ngày tính đến ${vnTime(now)}:`,
      '',
      `- Đăng ký mới: ${c.total} (trong đó ${c.suspect} nghi spam)`,
      `- Tổng cộng chưa liên hệ (đang ở trạng thái "Mới", kể cả đăng ký từ trước tuần này và đăng ký nghi spam): ${c.open}`,
      '',
      `Xem và cập nhật: ${origin}/staff/leads`,
      '',
      'Email này đến mỗi sáng thứ Hai, kể cả khi không có đăng ký nào, để biết email báo đăng ký vẫn gửi được. Tuần nào không thấy, báo anh Trí.',
    ].join('\n'),
  };
}

/** Sends to ALERT_TO. Returns false (without sending) when email is not configured. */
export async function sendMail(env: Env, m: Message): Promise<boolean> {
  if (!env.MAIL || !env.ALERT_TO || !env.ALERT_FROM) return false;
  await env.MAIL.send({ from: { name: 'Website Linglot', email: env.ALERT_FROM }, to: env.ALERT_TO, subject: m.subject, text: m.text });
  return true;
}

/** Posts to Telegram. Returns false when Telegram is not configured. */
export async function sendTelegram(env: Env, m: Message): Promise<boolean> {
  if (!env.TELEGRAM_TOKEN || !env.TELEGRAM_CHAT) return false;
  const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT, text: `${m.subject}\n\n${m.text}`.slice(0, 4000), disable_web_page_preview: true }),
  });
  if (!res.ok) throw new Error(`Telegram answered ${res.status}`);
  return true;
}

/** Sends every configured alert; never throws. True when at least one alert went out. */
export async function alertLead(env: Env, lead: LeadRecord, origin: string, saved: boolean): Promise<boolean> {
  const m = leadAlert(lead, origin, saved);
  const results = await Promise.allSettled([sendMail(env, m), sendTelegram(env, m)]);
  let sent = false;
  for (const [i, r] of results.entries()) {
    if (r.status === 'fulfilled') sent ||= r.value;
    else console.error(`lead ${lead.id}: ${i === 0 ? 'email' : 'Telegram'} alert failed:`, String(r.reason));
  }
  return sent;
}

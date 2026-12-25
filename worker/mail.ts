/**
 * Staff alerts: one email per new lead (and Telegram when both Telegram settings are set), and the
 * morning digest of leads nobody has marked as contacted. Messages are plain text in Vietnamese,
 * because the people reading them run the centre in Vietnamese. Sending uses the send_email
 * binding's message builder, so no MIME is assembled here. Nothing in this file may throw into a
 * request: callers run it under ctx.waitUntil and every failure is caught and logged.
 */
import { t } from '../src/i18n/ui';
import { today } from './counters';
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
    `Xem và cập nhật trạng thái: ${origin}/staff/leads?status=new`,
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

/**
 * The morning email: the rows it lists, how many are waiting in all, and whether some of yesterday's
 * alerts were paused (then the newest come first, also those younger than 12 hours).
 */
export function digest(rows: DigestRow[], waiting: { total: number; suspect: number }, paused: boolean, origin: string): Message {
  const lines = rows.map((r) => {
    const subj = r.subjects ? subjectNames(r.subjects.split(',').filter((s): s is Subject => s in SUBJECT_KEYS)) : '';
    return [
      `- ${vnTime(r.created_at)} · ${oneLine(r.parent_name, 80)} · ${displayPhone(r.phone)} · lớp ${r.grade}${subj ? ` · ${subj}` : ''}${r.suspect ? ' · [nghi spam]' : ''}`,
      `  Zalo: https://zalo.me/${r.phone}`,
    ].join('\n');
  });
  const about = [paused ? '' : 'đã quá 12 giờ', waiting.suspect ? `trong đó ${waiting.suspect} nghi spam` : ''].filter(Boolean).join('; ');
  return {
    subject: `Còn ${waiting.total} đăng ký chưa liên hệ${about ? ` (${about})` : ''}`,
    text: [
      paused
        ? 'Hôm qua website tạm dừng một số email báo. Dưới đây là các đăng ký còn ở trạng thái “Mới”, xếp đăng ký gần nhất lên đầu, kể cả đăng ký gửi chưa quá 12 giờ:'
        : 'Các đăng ký dưới đây vẫn ở trạng thái “Mới” sau hơn 12 giờ:',
      '',
      ...lines,
      ...(waiting.total > rows.length ? [`… và ${waiting.total - rows.length} đăng ký khác.`] : []),
      '',
      `Gọi hoặc nhắn Zalo, rồi chọn “Đã liên hệ” và bấm Lưu tại: ${origin}/staff/leads?status=new`,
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

/*
 * The four emails that say something is wrong today (D-061), each sent once a day at most (onceADay in
 * worker/counters.ts). The staff guides quote their subjects.
 */
const GUIDE = 'https://github.com/Linglotedu/linglot-website/blob/main/docs/huong-dan/khi-bi-tan-cong.md';
/** When the limits of a day start again. */
const morning = (now: number) => `7 giờ sáng ngày ${vnTime((today(now) + 1) * 86_400_000).slice(0, 5)}`;

/**
 * The day's alerts for suspect enquiries are used up; parents' enquiries still have theirs. It also says
 * what comes next, because nothing is sent when suspect ones are no longer stored (MAX in worker/lead.ts).
 */
export const junkAlertsPaused = (now: number, origin: string): Message => ({
  subject: 'Nhiều đăng ký nghi spam: website tạm dừng email báo cho loại này',
  text: [
    `Hôm nay website nhận nhiều đăng ký nghi spam. Để hộp thư không bị đầy, đăng ký nghi spam sẽ không có email báo riêng cho đến ${morning(now)}. Các đăng ký khác vẫn có email báo.`,
    '',
    'Hãy báo anh Trí. Phụ huynh thật đôi khi cũng bị ghi là nghi spam, nên hãy xem qua danh sách này:',
    `${origin}/staff/leads?suspect=1`,
    '',
    'Nếu đăng ký rác vẫn đến nhiều, website sẽ tạm ngừng lưu đăng ký nghi spam và mời người gửi nhắn Zalo hoặc gọi, nên hãy để ý cả tin nhắn Zalo và cuộc gọi.',
  ].join('\n'),
});

/** The day's alerts for ordinary enquiries are used up. */
export const alertsPaused = (now: number, origin: string): Message => ({
  subject: 'Quá nhiều đăng ký trong ngày: website tạm dừng email báo đăng ký mới',
  text: [
    `Hôm nay website nhận quá nhiều đăng ký. Để hộp thư không bị đầy, đăng ký mới sẽ không có email báo riêng cho đến ${morning(now)}.`,
    '',
    'Đăng ký vẫn được lưu trong danh sách. Hãy báo anh Trí, và mở danh sách để không bỏ sót phụ huynh:',
    `${origin}/staff/leads?status=new`,
  ].join('\n'),
});

/** The day's room for ordinary enquiries is used up: every parent who sends the form gets it back. */
export const formClosed = (now: number): Message => ({
  subject: 'Form đăng ký đã ngừng nhận đến 7 giờ sáng',
  text: [
    `Hôm nay website nhận quá nhiều đăng ký nên không nhận thêm cho đến ${morning(now)}. Phụ huynh gửi form sẽ thấy lời nhắn: “Chưa gửi được. Bố mẹ nhắn Zalo hoặc gọi điện cho Linglot.”`,
    '',
    'Hãy báo anh Trí ngay, và để ý tin nhắn Zalo, điện thoại của phụ huynh. Cách xử lý, dành cho anh Trí:',
    GUIDE,
  ].join('\n'),
});

/** A good part of the day's free requests is used up (worker/allowance.ts). */
export const manyRequests = (now: number, count: number): Message => ({
  subject: 'Website có lượng truy cập bất thường',
  text: [
    `Tính từ 7 giờ sáng, máy chủ của website đã nhận khoảng ${count.toLocaleString('vi-VN')} lượt truy cập, bằng một phần tư mức miễn phí của cả ngày. Nếu dùng hết, form đăng ký, danh sách đăng ký và việc đăng nhập trang sửa nội dung sẽ ngừng đến ${morning(now)}. Phụ huynh vẫn xem được website, nhắn Zalo và gọi được.`,
    '',
    'Hãy báo anh Trí ngay. Cách xử lý, dành cho anh Trí:',
    GUIDE,
  ].join('\n'),
});

/** Sends a message through every configured channel; never throws. True when at least one took it. */
export async function notify(env: Env, m: Message, about: string): Promise<boolean> {
  const results = await Promise.allSettled([sendMail(env, m), sendTelegram(env, m)]);
  let sent = false;
  for (const [i, r] of results.entries()) {
    if (r.status === 'fulfilled') sent ||= r.value;
    else console.error(`${about}: ${i === 0 ? 'email' : 'Telegram'} alert failed:`, String(r.reason));
  }
  return sent;
}

export const alertLead = (env: Env, lead: LeadRecord, origin: string, saved: boolean): Promise<boolean> =>
  notify(env, leadAlert(lead, origin, saved), `lead ${lead.id}`);

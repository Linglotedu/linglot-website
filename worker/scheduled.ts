/**
 * The daily cron (00:00 UTC = 07:00 Vietnam time):
 *  - leads not enrolled are deleted 365 days after they came in (spec §11.3, privacy page);
 *  - beacon events are deleted after 400 days, the day's counters (hashed addresses among them) when
 *    the day is over;
 *  - a digest email lists leads still "new" after 12 hours, or the newest of all when some of
 *    yesterday's alerts were paused (D-061). No email when there are none;
 *  - in enrolment season, an email when no real (not suspect) lead has come in for 48 hours
 *    (spec §14, D-042), so a broken form or a dead link in a Facebook post is noticed within two days;
 *  - every Monday, a heartbeat with the week's counts (D-041), sent even when they are zero, so
 *    the staff notice when alert emails stop arriving.
 */
import { SITE_ORIGIN } from '../src/i18n/routes';
import { today } from './counters';
import type { Env } from './env';
import { digest, sendMail, vnTime, weekly, type DigestRow } from './mail';

const DAY = 86_400_000;

/**
 * Runs every step even when an earlier one fails (D-048): a D1 error in the clean-up, the digest or
 * the quiet alert must not stop the Monday heartbeat, whose absence the staff report as "alert
 * emails have stopped". Each failure is logged under its step's name; the run then rejects with the
 * first one, so the cron shows as failed in the Cloudflare dashboard.
 */
export async function runDaily(env: Env, now = Date.now()): Promise<void> {
  const steps: [string, () => Promise<void>][] = [
    // Before the clean-up, which deletes the counters that say whether alerts were paused yesterday.
    ['digest', () => digestStep(env, now)],
    ['retention', () => retention(env, now)],
    ['quiet alert', () => quietAlert(env, now)],
    ['weekly heartbeat', () => heartbeat(env, now)],
  ];
  const failed: unknown[] = [];
  for (const [name, step] of steps) {
    try {
      await step();
    } catch (e) {
      console.error(`${name} failed:`, String(e));
      failed.push(e);
    }
  }
  if (failed.length) throw failed[0];
}

async function retention(env: Env, now: number): Promise<void> {
  const [leads, events, counters] = await env.DB.batch([
    env.DB.prepare(`DELETE FROM leads WHERE status != 'enrolled' AND created_at < ?`).bind(now - 365 * DAY),
    env.DB.prepare('DELETE FROM events WHERE created_at < ?').bind(now - 400 * DAY),
    env.DB.prepare('DELETE FROM counters WHERE day < ?').bind(today(now)),
    // Not written since D-061 (migrations/0002_counters.sql). Remove this line one release before the
    // table: without the table the whole batch fails, and nothing would be deleted.
    env.DB.prepare('DELETE FROM rate'),
  ]);
  console.log(`retention: deleted ${leads.meta.changes} leads, ${events.meta.changes} events, ${counters.meta.changes} counters`);
}

async function digestStep(env: Env, now: number): Promise<void> {
  const paused = await env.DB.prepare(`SELECT 1 FROM counters WHERE day = ? AND key IN ('paused:alerts', 'paused:alerts:suspect')`)
    .bind(today(now) - 1)
    .first();
  const before = paused ? now : now - 12 * 3600_000;
  const waiting = await env.DB.prepare(
    `SELECT COUNT(*) AS total, COALESCE(SUM(suspect), 0) AS suspect FROM leads WHERE status = 'new' AND created_at < ?`,
  )
    .bind(before)
    .first<{ total: number; suspect: number }>();
  if (!waiting?.total) return;
  // Suspect ones last, so junk that is marked does not hide a parent, and 100 in all, so a flood does not
  // make the email too heavy to build. After a pause the newest come first: they had no alert.
  const { results } = await env.DB.prepare(
    `SELECT created_at, parent_name, phone, grade, subjects, suspect FROM leads
     WHERE status = 'new' AND created_at < ? ORDER BY suspect, created_at ${paused ? 'DESC' : 'ASC'} LIMIT 100`,
  )
    .bind(before)
    .all<DigestRow>();
  try {
    await sendMail(env, digest(results, waiting, paused !== null, SITE_ORIGIN));
  } catch (e) {
    console.error('digest email failed:', String(e));
  }
}

/** Monday in Vietnam time (the cron runs at 07:00 there). */
const isMonday = (now: number) => new Date(now + 7 * 3600_000).getUTCDay() === 1;

/** The weekly heartbeat (D-041): counts only, every Monday, zero or not. */
async function heartbeat(env: Env, now: number): Promise<void> {
  if (!isMonday(now)) return;
  // A failing query throws, so runDaily marks the cron as failed (D-048); a failing send is only logged,
  // as for the digest and the quiet alert.
  const week = await env.DB.prepare(
    'SELECT COUNT(*) AS total, COALESCE(SUM(suspect), 0) AS suspect FROM leads WHERE created_at >= ? AND created_at < ?',
  )
    .bind(now - 7 * DAY, now)
    .first<{ total: number; suspect: number }>();
  const open = await env.DB.prepare(`SELECT COUNT(*) AS n FROM leads WHERE status = 'new'`).first<{ n: number }>();
  try {
    await sendMail(env, weekly({ total: week?.total ?? 0, suspect: week?.suspect ?? 0, open: open?.n ?? 0 }, SITE_ORIGIN, now));
  } catch (e) {
    console.error('weekly heartbeat email failed:', String(e));
  }
}

/**
 * Months (Vietnam time) when parents choose classes: January to June (HSG results, vào 10 and
 * chuyên, exams) and August (new school year). Spec §15, seasonal calendar.
 */
const SEASON = new Set([1, 2, 3, 4, 5, 6, 8]);
const H = 3600_000;

/**
 * "0 leads in 48 h" in season: one email when the newest lead turns 48 hours old (the first run
 * between 48 and 72 hours), then a reminder each Monday while it stays quiet. Nothing before the
 * first lead ever, so an unlaunched site sends no alerts. Suspect leads do not count (D-042): a bot
 * filling the form would otherwise hide a form that real parents can no longer send.
 */
async function quietAlert(env: Env, now: number): Promise<void> {
  const vn = new Date(now + 7 * H);
  if (!SEASON.has(vn.getUTCMonth() + 1)) return;
  const row = await env.DB.prepare('SELECT MAX(created_at) AS last FROM leads WHERE suspect = 0').first<{ last: number | null }>();
  const last = row?.last;
  if (!last) return;
  const quiet = now - last;
  if (quiet < 48 * H) return;
  if (quiet >= 72 * H && !isMonday(now)) return;
  try {
    await sendMail(env, {
      subject: 'Không có đăng ký nào từ website trong 2 ngày',
      text: [
        `Đăng ký gần nhất đến lúc ${vnTime(last)}. Đang mùa tuyển sinh nên hãy kiểm tra form còn hoạt động:`,
        '',
        `1. Mở ${SITE_ORIGIN}/lien-he trên điện thoại, gửi thử form bằng số của mình.`,
        '2. Trong một phút phải có email "Đăng ký mới". Nếu không có, báo anh Trí.',
        `3. Xóa đăng ký thử ở ${SITE_ORIGIN}/staff/leads (Xóa vĩnh viễn).`,
        '',
        'Nếu form vẫn chạy thì không cần làm gì thêm. Email này nhắc lại mỗi thứ Hai khi vẫn chưa có đăng ký mới.',
      ].join('\n'),
    });
  } catch (e) {
    console.error('quiet alert email failed:', String(e));
  }
}

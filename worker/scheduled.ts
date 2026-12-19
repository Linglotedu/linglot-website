/**
 * The daily cron (00:00 UTC = 07:00 Vietnam time):
 *  - leads not enrolled are deleted 365 days after they came in (spec §11.3, privacy page);
 *  - beacon events are deleted after 400 days, hashed-IP rate rows after a day;
 *  - a digest email lists leads still "new" after 12 hours. No email when there are none;
 *  - in enrolment season, an email when no lead has come in for 48 hours (spec §14), so a broken
 *    form or a dead link in a Facebook post is noticed within two days.
 */
import { SITE_ORIGIN } from '../src/i18n/routes';
import type { Env } from './env';
import { digest, sendMail, vnTime, type DigestRow } from './mail';

const DAY = 86_400_000;

export async function runDaily(env: Env, now = Date.now()): Promise<void> {
  const [leads, events, rate] = await env.DB.batch([
    env.DB.prepare(`DELETE FROM leads WHERE status != 'enrolled' AND created_at < ?`).bind(now - 365 * DAY),
    env.DB.prepare('DELETE FROM events WHERE created_at < ?').bind(now - 400 * DAY),
    env.DB.prepare('DELETE FROM rate WHERE created_at < ?').bind(now - DAY),
  ]);
  console.log(`retention: deleted ${leads.meta.changes} leads, ${events.meta.changes} events, ${rate.meta.changes} rate rows`);

  const { results } = await env.DB.prepare(
    `SELECT created_at, parent_name, phone, grade, subjects, suspect FROM leads
     WHERE status = 'new' AND created_at < ? ORDER BY created_at`,
  )
    .bind(now - 12 * 3600_000)
    .all<DigestRow>();
  if (results.length > 0) {
    try {
      await sendMail(env, digest(results, SITE_ORIGIN));
    } catch (e) {
      console.error('digest email failed:', String(e));
    }
  }
  await quietAlert(env, now);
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
 * first lead ever, so an unlaunched site sends no alerts.
 */
async function quietAlert(env: Env, now: number): Promise<void> {
  const vn = new Date(now + 7 * H);
  if (!SEASON.has(vn.getUTCMonth() + 1)) return;
  const row = await env.DB.prepare('SELECT MAX(created_at) AS last FROM leads').first<{ last: number | null }>();
  const last = row?.last;
  if (!last) return;
  const quiet = now - last;
  if (quiet < 48 * H) return;
  if (quiet >= 72 * H && vn.getUTCDay() !== 1) return;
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

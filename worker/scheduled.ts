/**
 * The daily cron (00:00 UTC = 07:00 Vietnam time):
 *  - leads not enrolled are deleted 365 days after they came in (spec §11.3, privacy page);
 *  - beacon events are deleted after 400 days, hashed-IP rate rows after a day;
 *  - a digest email lists leads still "new" after 12 hours. No email when there are none.
 */
import { SITE_ORIGIN } from '../src/i18n/routes';
import type { Env } from './env';
import { digest, sendMail, type DigestRow } from './mail';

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
  if (results.length === 0) return;
  try {
    await sendMail(env, digest(results, SITE_ORIGIN));
  } catch (e) {
    console.error('digest email failed:', String(e));
  }
}

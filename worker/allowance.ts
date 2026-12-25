/**
 * A warning while there is still time (D-061). Cloudflare's free plan lets the Worker answer 100,000
 * requests a day and does not say when they run low; once they are gone, the form, the staff list and
 * the CMS sign-in stop until 07:00. Writing down every request would use up the database instead, so
 * one in a hundred is counted, picked at random, and at a quarter of the allowance staff get one email.
 */
import { onceADay, today } from './counters';
import type { Env } from './env';
import { manyRequests, notify } from './mail';

const ONE_IN = 100;
export const WARN_AT = 25_000;

/** Runs beside every request, under ctx.waitUntil. Never throws. */
export async function countRequest(env: Env, now = Date.now()): Promise<void> {
  if (Math.random() * ONE_IN >= 1) return;
  try {
    const row = await env.DB.prepare(
      `INSERT INTO counters (day, key, n) VALUES (?1, 'requests', 1)
       ON CONFLICT (day, key) DO UPDATE SET n = n + 1 RETURNING n`,
    )
      .bind(today(now))
      .first<{ n: number }>();
    if (row && row.n * ONE_IN >= WARN_AT) await onceADay(env, now, 'requests:warned', () => notify(env, manyRequests(now, WARN_AT), 'requests'));
  } catch (e) {
    console.error('request not counted:', String(e));
  }
}

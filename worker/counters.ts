/**
 * How often something happened today (D-061): forms from one address, enquiries stored, alert emails
 * sent, clicks kept. Past a limit a flood costs a few rows read and none written, so nobody outside can
 * use up the day's free database allowance. Forms and clicks are read first and counted later: requests
 * at the same moment may read the same number and pass a limit by a few, which does no harm. Emails are
 * counted in the same step that allows them, so there are never more than the limit.
 *
 * A day starts at 00:00 UTC, 07:00 in Vietnam: the hour when Cloudflare's daily allowances start again
 * and the daily job deletes the days before.
 */
import type { Env } from './env';

export const today = (now: number) => Math.floor(now / 86_400_000);

/** Reads today's numbers for these keys. A key not counted yet is 0. */
export async function counted(env: Env, now: number, keys: string[]): Promise<(key: string) => number> {
  const { results } = await env.DB.prepare(
    `SELECT key, n FROM counters WHERE day = ?1 AND key IN (${keys.map((_, i) => `?${i + 2}`).join(', ')})`,
  )
    .bind(today(now), ...keys)
    .all<{ key: string; n: number }>();
  const n = new Map(results.map((r) => [r.key, r.n]));
  return (key) => n.get(key) ?? 0;
}

/** The statement that adds one to a key's number for today. */
export const addOne = (env: Env, now: number, key: string): D1PreparedStatement =>
  env.DB.prepare('INSERT INTO counters (day, key, n) VALUES (?1, ?2, 1) ON CONFLICT (day, key) DO UPDATE SET n = n + 1').bind(today(now), key);

/** Adds one to a key's number for today unless it has reached max already. True when it was added. */
export async function takeOne(env: Env, now: number, key: string, max: number): Promise<boolean> {
  const row = await env.DB.prepare(
    `INSERT INTO counters (day, key, n) VALUES (?1, ?2, 1)
     ON CONFLICT (day, key) DO UPDATE SET n = n + 1 WHERE n < ?3 RETURNING n`,
  )
    .bind(today(now), key, max)
    .first();
  return row !== null;
}

const RETRY_MS = 10 * 60_000;

/**
 * Sends something once in a day, however many requests ask for it at the same moment. The key's number is
 * the time until which nobody else sends it: ten minutes from now while this request tries, tomorrow once
 * `send` says that it went out. Never throws.
 */
export async function onceADay(env: Env, now: number, key: string, send: () => Promise<boolean>): Promise<void> {
  try {
    const mine = await env.DB.prepare(
      `INSERT INTO counters (day, key, n) VALUES (?1, ?2, ?3)
       ON CONFLICT (day, key) DO UPDATE SET n = ?3 WHERE n <= ?4 RETURNING n`,
    )
      .bind(today(now), key, now + RETRY_MS, now)
      .first();
    if (!mine || !(await send())) return;
    await env.DB.prepare('UPDATE counters SET n = ?3 WHERE day = ?1 AND key = ?2').bind(today(now), key, now + 86_400_000).run();
  } catch (e) {
    console.error(`${key} failed:`, String(e));
  }
}

import { createExecutionContext, env, waitOnExecutionContext } from 'cloudflare:test';
import { vi } from 'vitest';
import worker from '../../worker/index';
import type { Env } from '../../worker/env';

export const ORIGIN = 'https://linglot.vn';

/** A form post as the static page sends it with JavaScript off (no ts change, no UTM). */
export function noJsForm(over: Record<string, string | string[] | undefined> = {}): URLSearchParams {
  const base: Record<string, string | string[] | undefined> = {
    phone: '0961 704 435',
    parent_name: 'Nguyễn Thị Lan',
    grade: '8',
    'subjects[]': ['english', 'maths'],
    note: 'Con cần ôn thi vào lớp 10',
    consent_contact: 'on',
    lang: 'vi',
    page: 'home',
    website: '',
    ...over,
  };
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(base)) {
    if (v === undefined) continue;
    for (const x of Array.isArray(v) ? v : [v]) p.append(k, x);
  }
  return p;
}

export function fakeMail() {
  return { send: vi.fn(async (_m: unknown) => ({ messageId: 'test' })) };
}

/** Calls the Worker's fetch handler directly and waits for its background work (alerts). */
export async function call(request: Request, over: Partial<Env> = {}) {
  const e = { ...env, ...over } as Env;
  const ctx = createExecutionContext();
  const res = await worker.fetch(request as Parameters<typeof worker.fetch>[0], e, ctx);
  await waitOnExecutionContext(ctx);
  return res;
}

export function postLead(
  body: URLSearchParams | FormData,
  opts: { headers?: Record<string, string>; env?: Partial<Env> } = {},
) {
  const headers = new Headers({ 'CF-Connecting-IP': '203.0.113.7', Referer: `${ORIGIN}/lien-he`, ...opts.headers });
  if (body instanceof URLSearchParams) headers.set('Content-Type', 'application/x-www-form-urlencoded');
  return call(new Request(`${ORIGIN}/api/lead`, { method: 'POST', headers, body }), opts.env);
}

/** Today's counters (worker/counters.ts), with a hashed address shown as "ip" and its IPv6 block as "block". */
export async function counters(): Promise<Record<string, number>> {
  const { results } = await env.DB.prepare('SELECT key, n FROM counters').all<{ key: string; n: number }>();
  return Object.fromEntries(results.map((r) => [r.key.replace(/^(ip|block):.*/, '$1'), r.n]));
}

/** Makes a counter look as if it already stood at n today; 'ip' and 'block' are where the last form came from. */
export async function setCounter(key: string, n: number) {
  const day = Math.floor(Date.now() / 86_400_000);
  if (key === 'ip' || key === 'block') await env.DB.prepare('UPDATE counters SET n = ? WHERE key LIKE ?').bind(n, `${key}:%`).run();
  else await env.DB.prepare('INSERT OR REPLACE INTO counters (day, key, n) VALUES (?, ?, ?)').bind(day, key, n).run();
}

export async function leads() {
  const { results } = await env.DB.prepare('SELECT * FROM leads ORDER BY created_at').all<Record<string, unknown>>();
  return results;
}

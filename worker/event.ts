/**
 * POST /api/event: the first-party click and form beacon (spec §8.5, src/scripts/beacon.ts).
 * sendBeacon posts a JSON string as text/plain; application/json is accepted too. Only known
 * event names are stored, and channel, location and language only from their allow-lists (other
 * values become null). The two remaining strings are bounded: `page` must look like a URL path
 * (letters, digits and - _ . ~ % /, up to 200 characters) and `utm_source` is cut to 100
 * characters. No IP, user agent or identifier is kept.
 */
import { readCapped } from './body';
import type { Env } from './env';

export const MAX_EVENT_BODY = 2048;
const NAMES = new Set(['cta_click', 'form_start', 'form_submit', 'lang_switch']);
const CHANNELS = new Set(['zalo', 'call', 'messenger', 'form']);
// Every data-loc value in src/ (tests/unit/beacon.test.ts checks): 'results' is the results-page call to action.
export const LOCATIONS = new Set(['hero', 'sticky', 'section', 'teacher', 'footer', 'header', 'form', 'results']);

const status = (code: number, text?: string) => new Response(text ?? null, { status: code });
const pick = (allowed: Set<string>, ...xs: unknown[]) => {
  const x = xs.find((v) => typeof v === 'string');
  return typeof x === 'string' && allowed.has(x) ? x : null;
};

export async function handleEvent(request: Request, env: Env): Promise<Response> {
  const origin = request.headers.get('Origin');
  if (origin && origin !== 'null' && origin !== new URL(request.url).origin) return status(403, 'Forbidden');
  const bytes = await readCapped(request, MAX_EVENT_BODY);
  if (!bytes) return status(413, 'Payload too large');
  const body = new TextDecoder().decode(bytes);

  let e: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(body);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return status(400, 'Bad event');
    e = parsed as Record<string, unknown>;
  } catch {
    return status(400, 'Bad event');
  }
  if (typeof e.name !== 'string' || !NAMES.has(e.name)) return status(400, 'Unknown event');

  const page = typeof e.page === 'string' && /^\/[A-Za-z0-9\-_.~%/]{0,199}$/.test(e.page) ? e.page : null;
  const lang = e.lang === 'vi' || e.lang === 'en' ? e.lang : null;
  const utm = typeof e.utm_source === 'string' && e.utm_source ? e.utm_source.slice(0, 100) : null;
  const inApp = e.in_app === true || e.in_app === 1 || e.in_app === '1' ? 1 : 0;

  try {
    await env.DB.prepare(
      'INSERT INTO events (created_at, name, page, lang, channel, location, in_app, utm_source) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    )
      .bind(Date.now(), e.name, page, lang, pick(CHANNELS, e.channel, e.cta), pick(LOCATIONS, e.location, e.loc), inApp, utm)
      .run();
  } catch (err) {
    console.error('event: could not store in D1:', String(err));
    return status(503);
  }
  return status(204);
}

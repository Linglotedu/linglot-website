import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { call, counters, ORIGIN, setCounter } from './helpers';

const beacon = (body: string, headers: Record<string, string> = {}) =>
  call(new Request(`${ORIGIN}/api/event`, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8', ...headers }, body }));

const events = async () => (await env.DB.prepare('SELECT * FROM events').all<Record<string, unknown>>()).results;

describe('POST /api/event', () => {
  it('rejects an unknown event name with 400', async () => {
    expect((await beacon(JSON.stringify({ name: 'hack', page: '/', lang: 'vi' }))).status).toBe(400);
    expect(await events()).toHaveLength(0);
  });

  it('stores a cta_click sent by the beacon (cta/loc names, text/plain body) and returns 204', async () => {
    const res = await beacon(JSON.stringify({ name: 'cta_click', cta: 'zalo', loc: 'sticky', page: '/toan', lang: 'vi', in_app: true }));
    expect(res.status).toBe(204);
    const [e] = await events();
    expect(e).toMatchObject({ name: 'cta_click', channel: 'zalo', location: 'sticky', page: '/toan', lang: 'vi', in_app: 1 });
  });

  it('accepts application/json and the channel/location names', async () => {
    const res = await beacon(JSON.stringify({ name: 'form_start', channel: 'form', location: 'form', page: '/en', lang: 'en', utm_source: 'fb' }), { 'Content-Type': 'application/json' });
    expect(res.status).toBe(204);
    expect((await events())[0]).toMatchObject({ name: 'form_start', channel: 'form', location: 'form', lang: 'en', utm_source: 'fb', in_app: 0 });
  });

  it('stores the location of the results-page call to action', async () => {
    await beacon(JSON.stringify({ name: 'cta_click', cta: 'zalo', loc: 'results', page: '/thanh-tich', lang: 'vi' }));
    expect((await events())[0]).toMatchObject({ channel: 'zalo', location: 'results' });
  });

  it('drops unknown channel, location and language values instead of storing them', async () => {
    await beacon(JSON.stringify({ name: 'lang_switch', channel: '<x>', location: 'evil', lang: 'fr', page: '/' }));
    expect((await events())[0]).toMatchObject({ channel: null, location: null, lang: null });
  });

  it('rejects a body over 2 KB (413), bad JSON (400) and GET (405)', async () => {
    expect((await beacon(JSON.stringify({ name: 'form_start', page: 'x'.repeat(2100) }))).status).toBe(413);
    expect((await beacon('{not json')).status).toBe(400);
    expect((await call(new Request(`${ORIGIN}/api/event`))).status).toBe(405);
    expect(await events()).toHaveLength(0);
  });

  it('keeps at most 2,000 clicks a day; past that it writes nothing and answers as usual (D-061)', async () => {
    await setCounter('clicks', 1999);
    const click = JSON.stringify({ name: 'cta_click', cta: 'zalo', loc: 'hero', page: '/', lang: 'vi' });
    expect((await beacon(click)).status).toBe(204);
    expect(await events()).toHaveLength(1);
    expect((await beacon(click)).status).toBe(204);
    expect(await events()).toHaveLength(1);
    expect(await counters()).toEqual({ clicks: 2000 });
  });

  it('rejects events posted from another site', async () => {
    expect((await beacon(JSON.stringify({ name: 'form_start', page: '/' }), { Origin: 'https://evil.example' })).status).toBe(403);
  });
  it('stores page only when it looks like a URL path', async () => {
    await call(new Request(`${ORIGIN}/api/event`, { method: 'POST', body: JSON.stringify({ name: 'form_start', page: '/x <b>hi</b>' }) }));
    await call(new Request(`${ORIGIN}/api/event`, { method: 'POST', body: JSON.stringify({ name: 'form_start', page: '/tieng-anh/ielts' }) }));
    expect((await events()).map((e) => e.page)).toEqual([null, '/tieng-anh/ielts']);
  });
});

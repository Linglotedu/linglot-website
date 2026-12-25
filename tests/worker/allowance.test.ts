import { describe, expect, it, vi } from 'vitest';
import { call, counters, fakeMail, ORIGIN, setCounter } from './helpers';

/** Cloudflare gives the Worker 100,000 free requests a day and does not say when they run low (D-061). */
describe('the free requests of a day', () => {
  const pick = (yes: boolean) => vi.spyOn(Math, 'random').mockReturnValue(yes ? 0.0099 : 0.01);
  const open = (mail = fakeMail()) =>
    call(new Request(`${ORIGIN}/api/lead`), { MAIL: mail as unknown as SendEmail, ALERT_TO: 'staff@example.com', ALERT_FROM: 'web@example.com' });

  it('one request in a hundred is counted', async () => {
    pick(true);
    await open();
    pick(false);
    await open();
    expect(await counters()).toEqual({ requests: 1 });
  });

  it('at a quarter of them one email tells staff, with the page that says what to do', async () => {
    pick(true);
    const mail = fakeMail();
    await setCounter('requests', 248);
    await open(mail);
    expect(mail.send).not.toHaveBeenCalled();
    for (let i = 0; i < 3; i++) await open(mail);
    expect(mail.send).toHaveBeenCalledTimes(1);
    const m = mail.send.mock.calls[0][0] as { subject: string; text: string };
    expect(m.subject).toBe('Website có lượng truy cập bất thường');
    expect(m.text).toContain('25.000');
    expect(m.text).toContain('docs/huong-dan/khi-bi-tan-cong.md');
  });

  it('a database that is down changes nothing for the visitor', async () => {
    pick(true);
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const DB = { prepare: () => { throw new Error('D1 down'); } } as unknown as D1Database;
    expect((await call(new Request(`${ORIGIN}/api/lead`), { DB })).status).toBe(303);
    err.mockRestore();
  });
});

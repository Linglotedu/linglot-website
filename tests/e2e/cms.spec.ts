import { expect, test } from '@playwright/test';

test('the CMS loads from this site in Vietnamese, under its own CSP, with nothing blocked', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile' && info.project.name !== 'desktop');
  const violations: string[] = [];
  const failed: string[] = [];
  page.on('console', (m) => {
    if (/Content.Security.Policy|Refused to/i.test(m.text())) violations.push(m.text());
  });
  page.on('requestfailed', (r) => failed.push(r.url()));
  const res = await page.goto('/admin/cms/');
  expect(res?.status()).toBe(200);
  expect(res?.headers()['x-robots-tag']).toContain('noindex');
  expect(res?.headers()['content-security-policy']).toContain('https://api.github.com');
  // The sign-in screen, in Vietnamese because the browser asks for vi-VN.
  await expect(page.getByText(/Đăng nhập/i).first()).toBeVisible({ timeout: 20_000 });
  expect(violations).toEqual([]);
  expect(failed.filter((u) => new URL(u).origin === new URL(page.url()).origin)).toEqual([]);
});

test('/admin and /admin/ go to the CMS (D-037)', async ({ request }, info) => {
  test.skip(info.project.name !== 'desktop');
  for (const path of ['/admin', '/admin/']) {
    const res = await request.get(path, { maxRedirects: 0 });
    expect(res.status(), path).toBe(301);
    expect(res.headers()['location'], path).toBe('/admin/cms/');
    expect(res.headers()['x-robots-tag'], path).toContain('noindex');
  }
});

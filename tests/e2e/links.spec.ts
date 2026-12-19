import { expect, test } from '@playwright/test';
import { alternate } from '../../src/i18n/routes';
import { open, PAGES } from './pages';

for (const p of PAGES) {
  test(`${p.path}: the language link opens the page in the other language`, async ({ page }) => {
    await open(page, p.path);
    const link = page.locator('a[data-lang-switch]').first();
    const href = await link.getAttribute('href');
    expect(href).toBe(alternate(p.id, p.lang));
    const res = await page.request.get(href!);
    expect(res.status()).toBe(200);
    await page.goto(href!);
    await expect(page.locator('html')).toHaveAttribute('lang', p.lang === 'vi' ? 'en' : 'vi');
  });
}

test('on the Vietnamese-only schedule page, "English" goes to the English home', async ({ page }) => {
  await page.goto('/lich-hoc');
  await expect(page.locator('a[data-lang-switch]').first()).toHaveAttribute('href', '/en');
  await page.locator('a[data-lang-switch]').first().click();
  await expect(page).toHaveURL(/\/en$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('every internal link on the home pages answers 200', async ({ page }) => {
  for (const home of ['/', '/en']) {
    await page.goto(home);
    const hrefs = await page.$$eval('a[href^="/"]', (as) => [...new Set(as.map((a) => a.getAttribute('href')!.split('#')[0]))]);
    for (const h of hrefs.filter(Boolean)) expect((await page.request.get(h)).status(), h).toBe(200);
  }
});

test('the staff area is closed without Cloudflare Access', async ({ page }) => {
  for (const path of ['/staff', '/staff/leads', '/staff/leads.csv']) {
    const res = await page.request.get(path, { maxRedirects: 0 });
    expect(res.status(), path).toBe(403);
    expect(res.headers()['x-robots-tag']).toContain('noindex');
  }
});

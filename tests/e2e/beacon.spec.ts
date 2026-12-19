import { expect, test } from '@playwright/test';

// Spec §8.5, final review SPEC-1: a click from a tagged link carries the link's utm_source, so taps
// on Zalo or Call (most parents never reach the form) are counted for the link that brought them.
test('a click on a page opened from a tagged link sends utm_source with the event', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile');
  const sent: Array<Record<string, unknown>> = [];
  await page.route('**/api/event', async (route) => {
    sent.push(JSON.parse(route.request().postData() ?? '{}'));
    await route.fulfill({ status: 204 });
  });
  // Keep the page here: the click is counted, the Zalo app is not opened.
  await page.addInitScript(() => window.addEventListener('click', (e) => e.preventDefault()));
  await page.goto('/?utm_source=facebook&utm_medium=post');
  await page.locator('a[data-cta="zalo"][data-loc="hero"]').click();
  await expect.poll(() => sent.length).toBeGreaterThan(0);
  expect(sent[0]).toMatchObject({ name: 'cta_click', cta: 'zalo', loc: 'hero', utm_source: 'facebook', page: '/' });

  sent.length = 0;
  await page.goto('/');
  await page.locator('a[data-cta="zalo"][data-loc="hero"]').click();
  await expect.poll(() => sent.length).toBeGreaterThan(0);
  expect(sent[0].utm_source).toBeNull();
});

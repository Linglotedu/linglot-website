import { expect, test } from '@playwright/test';
import { open } from './pages';

for (const path of ['/', '/en']) {
  test(`${path}: the first result figure is inside the first phone screen (360 × 780)`, async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile');
    await page.setViewportSize({ width: 360, height: 780 });
    await open(page, path);
    await page.evaluate(() => document.fonts.ready);
    const fact = await page.locator('.proof .fact').first().boundingBox();
    expect(fact).not.toBeNull();
    expect(fact!.y + fact!.height).toBeLessThanOrEqual(780);
  });
}

test('a result link from a Facebook post (#ket-qua-…) scrolls to that row and marks it', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile');
  await open(page, '/thanh-tich#ket-qua-hsg-toan-phan-dieu-vy');
  const row = page.locator('#ket-qua-hsg-toan-phan-dieu-vy');
  await expect(row).toBeInViewport();
  expect(await row.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('solid');
  // The row is not hidden under the sticky group chips.
  const chips = await page.locator('.jump').boundingBox();
  const box = await row.boundingBox();
  expect(box!.y).toBeGreaterThanOrEqual(chips!.y + chips!.height - 1);
});

test('the group chips jump to their group without JavaScript', async ({ browser }, info) => {
  test.skip(info.project.name !== 'mobile');
  const ctx = await browser.newContext({ ...info.project.use, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('/thanh-tich');
  await page.locator('.jump a[href^="#ielts-"]').click();
  await expect(page.locator('section.group[id^="ielts-"] :is(h2, h3)').first()).toBeInViewport();
  await ctx.close();
});

for (const path of ['/thanh-tich', '/en/results']) {
  test(`${path}: the group chips fit a 360 px screen, none cut at the edge`, async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile');
    await open(page, path);
    await page.evaluate(() => document.fonts.ready);
    const chips = page.locator('.jump-chip');
    // Three groups today; a fourth may scroll sideways, but three must fit.
    test.skip((await chips.count()) > 3);
    const list = (await page.locator('.jump-list').boundingBox())!;
    for (const box of await chips.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON())))
      expect(box.right, path).toBeLessThanOrEqual(list.x + list.width + 0.5);
  });

  test(`${path}: a link to the first result of a group also shows the group heading below the chips`, async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile');
    // No smooth scrolling, so the position is final when it is read.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, path);
    const firsts = await page.evaluate(() =>
      Array.from(document.querySelectorAll('section.group')).map((g) => g.querySelector('tbody tr[id], .result[id]')!.id),
    );
    for (const id of firsts) {
      // A fresh load each time, as from a Facebook post (not a same-page jump).
      await page.goto('about:blank');
      await page.goto(`${path}#${id}`);
      await expect(page.locator(`#${id}`)).toBeInViewport();
      const bar = (await page.locator('.jump').boundingBox())!;
      const heading = (await page.locator(`section.group:has(#${id}) :is(h2, h3)`).first().boundingBox())!;
      expect(heading.y, id).toBeGreaterThanOrEqual(bar.y + bar.height - 1);
    }
  });
}

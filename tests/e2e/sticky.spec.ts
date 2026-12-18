import { expect, test } from '@playwright/test';

test('the third sticky button is Messenger inside Facebook and "Đăng ký" elsewhere', async ({ page }, info) => {
  await page.goto('/toan');
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
  const third = page.locator('.sticky-bar .slot--third');
  await expect(page.locator('.sticky-bar')).toBeVisible();
  if (info.project.name === 'facebook') {
    await expect(third).toHaveAttribute('href', 'https://m.me/linglotacademy');
    await expect(third).toContainText('Messenger');
    await expect(third).toHaveAttribute('data-cta', 'messenger');
  } else {
    await expect(third).toContainText('Đăng ký');
    await expect(third).toHaveAttribute('data-cta', 'form');
  }
});

test('the sticky bar is hidden while the hero is on screen and shows once it scrolls away', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile');
  await page.goto('/');
  const bar = page.locator('.sticky-bar');
  await expect(bar).toBeHidden();
  await page.evaluate(() => window.scrollTo(0, 2000));
  await expect(bar).toBeVisible();
});

test('without JavaScript the sticky bar is always there', async ({ browser }, info) => {
  test.skip(info.project.name !== 'mobile');
  const ctx = await browser.newContext({ ...info.project.use, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('/');
  await expect(page.locator('.sticky-bar')).toBeVisible();
  await expect(page.locator('.sticky-bar .slot--third')).toContainText('Đăng ký');
  await ctx.close();
});

test('a visitor arriving from a Facebook link (referrer) also gets Messenger', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile');
  await page.goto('/toan', { referer: 'https://m.facebook.com/' });
  await expect(page.locator('.sticky-bar .slot--third')).toHaveAttribute('href', 'https://m.me/linglotacademy');
});

test('at 360 px each sticky pill keeps room inside its border (visual-2-V3)', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile');
  for (const path of ['/toan', '/en/maths', '/cam-on']) {
    await page.goto(path);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
    await expect(page.locator('.sticky-bar')).toBeVisible();
    const room = await page.evaluate(() =>
      Array.from(document.querySelectorAll<HTMLElement>('.sticky-bar .slot')).map((s) => {
        const box = s.getBoundingClientRect();
        const kids = Array.from(s.children).filter((c) => (c as HTMLElement).getBoundingClientRect().width > 0);
        const left = Math.min(...kids.map((c) => c.getBoundingClientRect().left));
        const right = Math.max(...kids.map((c) => c.getBoundingClientRect().right));
        return Math.min(left - box.left, box.right - right);
      }),
    );
    for (const r of room) expect(r, path).toBeGreaterThanOrEqual(8);
  }
});

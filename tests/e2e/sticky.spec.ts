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

test('the sticky bar appears as soon as the hero buttons have scrolled away, not after the whole hero (SPEC2-1)', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile');
  for (const path of ['/', '/toan', '/tieng-anh']) {
    await page.goto(path);
    const bar = page.locator('.sticky-bar');
    await expect(bar, path).toBeHidden();
    // Scroll until the buttons' bottom edge is just above the screen; the rest of the hero (proof
    // strip, the page's artefact) may still fill the screen.
    const heroLeft = await page.evaluate(() => {
      const cta = document.querySelector('.hero .cta')!.getBoundingClientRect();
      window.scrollTo(0, window.scrollY + cta.bottom + 2);
      return document.querySelector('.hero')!.getBoundingClientRect().bottom;
    });
    await expect(bar, path).toBeVisible();
    if (path === '/') expect(heroLeft, 'the home hero is still on screen').toBeGreaterThan(0);
  }
});

test('a focused control is never hidden behind the sticky bar (FE2-1, WCAG 2.4.11)', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile');
  for (const path of ['/', '/thanh-tich']) {
    await page.goto(path);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
    const bar = page.locator('.sticky-bar');
    await expect(bar).toBeVisible();
    const [padding, height] = await page.evaluate(() => [
      parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom) || 0,
      document.querySelector('.sticky-bar')!.getBoundingClientRect().height,
    ]);
    expect(padding, path).toBeGreaterThanOrEqual(height);
  }
  // The sticky group chips on the results page: focus scrolled upward lands below them.
  await page.goto('/thanh-tich');
  const [top, chips] = await page.evaluate(() => [
    parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0,
    document.querySelector('.jump')!.getBoundingClientRect().height,
  ]);
  expect(top).toBeGreaterThanOrEqual(chips);
  // Tabbing forward through the form: the focused control's bottom stays above the bar.
  await page.goto('/');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('#dang-ky').scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate(() => document.querySelector<HTMLElement>('#dang-ky input[type=radio]')?.focus());
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    const r = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      const b = document.querySelector('.sticky-bar')!;
      const shown = getComputedStyle(b).display !== 'none' && getComputedStyle(b).visibility !== 'hidden' && !b.classList.contains('is-off') && !b.classList.contains('is-kb');
      return { bottom: el.getBoundingClientRect().bottom, barTop: b.getBoundingClientRect().top, shown, tag: el.tagName };
    });
    if (r.shown) expect(r.bottom, r.tag).toBeLessThanOrEqual(r.barTop + 1);
  }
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

import { expect, test } from '@playwright/test';
import { PAGES } from './pages';

const STRESS = 'HỌC SINH ĐẠT GIẢI NHẤT TỈNH';

for (const p of PAGES) {
  test(`${p.path}: no sideways scroll, and long accented headings are not clipped`, async ({ page }) => {
    await page.goto(p.path);
    await page.evaluate(() => document.fonts.ready);
    const width = await page.evaluate(() => window.innerWidth);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

    // Put the stress heading in every heading, then check each still fits its box.
    const problems = await page.evaluate((text) => {
      const out: string[] = [];
      for (const h of Array.from(document.querySelectorAll<HTMLElement>('h1, h2, h3'))) {
        // Skip headings not shown on screen (display:none, or the 1 px visually-hidden pattern for screen readers).
        if (!h.offsetParent || h.getBoundingClientRect().width < 2) continue;
        h.textContent = text;
        const box = h.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(h);
        const r = range.getBoundingClientRect();
        const style = getComputedStyle(h);
        const clips = [style.overflow, style.overflowX, style.overflowY].some((v) => v !== 'visible');
        // Allow 1 px for rounding.
        if (r.right > box.right + 1 || r.left < box.left - 1) out.push(`${h.tagName} wider than its box`);
        if (clips && (r.top < box.top - 1 || r.bottom > box.bottom + 1)) out.push(`${h.tagName} accents clipped`);
        if (r.right > window.innerWidth + 1) out.push(`${h.tagName} past the screen edge`);
      }
      return out;
    }, STRESS);
    expect(problems).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

for (const p of PAGES) {
  test(`${p.path}: layout shift while loading stays at or under 0.05`, async ({ page }) => {
    await page.goto(p.path, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    const cls = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          let sum = 0;
          new PerformanceObserver((list) => {
            for (const e of list.getEntries() as Array<PerformanceEntry & { value: number; hadRecentInput: boolean }>) {
              if (!e.hadRecentInput) sum += e.value;
            }
          }).observe({ type: 'layout-shift', buffered: true });
          setTimeout(() => resolve(sum), 100);
        }),
    );
    expect(cls).toBeLessThanOrEqual(0.05);
  });
}

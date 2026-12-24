import { expect, test } from '@playwright/test';
import { open, PAGES } from './pages';
import { bindCompounds } from '../../src/lib/nbsp';

// Long accented capitals, and a heading whose words split badly at 360 px before they were bound
// (critique item 17). Both go through the same binding the build applies to headings.
const STRESS = ['HỌC SINH ĐẠT GIẢI NHẤT TỈNH', 'Kiểm tra trình độ qua Zoom'].map(bindCompounds);

for (const p of PAGES) {
  test(`${p.path}: no sideways scroll, and long accented headings are not clipped`, async ({ page }) => {
    await open(page, p.path);
    await page.evaluate(() => document.fonts.ready);
    const width = await page.evaluate(() => window.innerWidth);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

    // Put each stress heading in every heading, then check each still fits its box and no bound
    // word is split over two lines.
    const problems = await page.evaluate((texts) => {
      const out: string[] = [];
      for (const text of texts) {
        for (const h of Array.from(document.querySelectorAll<HTMLElement>('h1, h2, h3'))) {
          // Skip headings not shown on screen (display:none, or the 1 px visually-hidden pattern for screen readers).
          if (!h.offsetParent || h.getBoundingClientRect().width < 2) continue;
          h.textContent = text;
          const node = h.firstChild as Text;
          const top = (i: number) => {
            const r = document.createRange();
            r.setStart(node, i);
            r.setEnd(node, i + 1);
            return r.getBoundingClientRect().top;
          };
          for (let i = text.indexOf('\u00a0'); i > 0; i = text.indexOf('\u00a0', i + 1)) {
            if (Math.abs(top(i - 1) - top(i + 1)) > 1) out.push(`${h.tagName} splits "${text.slice(i - 4, i + 4)}"`);
          }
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
      }
      return out;
    }, STRESS);
    expect(problems).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

// The header was 22 px too wide on the narrowest phones, "Champion" broke into "Champio / n" in the
// short result rows of the home page, and "8.0" into "8. / 0" in the tiles of the results page.
for (const width of [320, 390, 1280]) {
  test(`at ${width} px no page scrolls sideways and no word or number is split over two lines`, async ({ page }, info) => {
    test.skip(info.project.name !== (width < 1000 ? 'mobile' : 'desktop'), 'each width once');
    test.slow();
    const problems: string[] = [];
    await page.setViewportSize({ width, height: 780 });
    for (const p of PAGES) {
      await open(page, p.path);
      await page.evaluate(() => document.fonts.ready);
      const found = await page.evaluate((w) => {
        const out: string[] = [];
        const extra = document.documentElement.scrollWidth - w;
        if (extra > 0) out.push(`${extra} px too wide`);
        for (const d of Array.from(document.querySelectorAll('details'))) d.open = true;
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
          const el = n.parentElement;
          // .hp is the form's hidden trap field, one pixel wide on purpose.
          if (!el || el.closest('script, style, svg, noscript, .hp') || !el.checkVisibility()) continue;
          for (const m of n.data.matchAll(/[\p{L}\p{M}\p{N}]+(?:[.,]\p{N}+)*/gu)) {
            const r = document.createRange();
            r.setStart(n, m.index);
            r.setEnd(n, m.index + m[0].length);
            const lines = new Set(Array.from(r.getClientRects()).filter((x) => x.width > 0).map((x) => Math.round(x.top)));
            if (lines.size > 1) out.push(`splits "${m[0]}"`);
          }
        }
        return Array.from(new Set(out));
      }, width);
      problems.push(...found.map((x) => `${width} px ${p.path}: ${x}`));
    }
    expect(problems).toEqual([]);
  });
}

// The header is one row at every width. When it was too full its icons were squeezed: the Menu icon
// was 0 px wide on a 390 px phone.
test('the header has room for everything in it', async ({ page }, info) => {
  const phone = info.project.name === 'mobile';
  for (const path of ['/thanh-tich', '/en/results']) {
    for (const width of phone ? [320, 360, 390, 412, 430, 450, 768] : [1200, 1280, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await open(page, path);
      await page.evaluate(() => document.fonts.ready);
      const found = await page.evaluate((before) => {
        const bar = document.querySelector('.site-header .bar')!;
        const actions = document.querySelector('.site-header .actions')!.getBoundingClientRect();
        return {
          squeezed: Array.from(bar.querySelectorAll('svg.icon')).filter((x) => x.checkVisibility() && x.getBoundingClientRect().width < Number(x.getAttribute('width')) - 0.5).length,
          over: Math.max(0, Math.round(actions.right - window.innerWidth)),
          gap: Math.round(actions.left - document.querySelector(before)!.getBoundingClientRect().right),
        };
      }, phone ? '.site-header .logo' : '.site-header .nav-list > li:last-child');
      expect(found, `${path} at ${width} px`).toMatchObject({ squeezed: 0, over: 0 });
      expect(found.gap, `${path} at ${width} px: room beside the ${phone ? 'logo' : 'menu'}`).toBeGreaterThanOrEqual(phone ? 4 : 12);
    }
  }
});

for (const p of PAGES) {
  test(`${p.path}: layout shift while loading stays at or under 0.05`, async ({ page }) => {
    // Slow 4G, so the fonts arrive late as they do on a phone and any swap shift shows up.
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200_000, uploadThroughput: 90_000 });
    // Hold the font files back as well, so the swap always lands after the first paint. Without
    // this, whether a fast machine draws the page before the fonts arrive is down to timing, and a
    // rewrap that a parent's phone shows on every load (0.07 on /en/online-classes) can pass here.
    await page.route('**/*.woff2', async (route) => {
      await new Promise((r) => setTimeout(r, 1500));
      await route.continue();
    });
    await open(page, p.path, { waitUntil: 'load' });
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

for (const p of PAGES) {
  test(`${p.path}: touch targets are at least 48 px and inputs at least 16 px`, async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile');
    await open(page, p.path);
    const small = await page.evaluate(() => {
      const out: string[] = [];
      const sel = '.btn, .slot, .chip > span, a.lang-link, summary, input[type=tel], input[type=text], textarea, button, .site-footer .links li a, .site-footer .legal-links a';
      for (const el of Array.from(document.querySelectorAll<HTMLElement>(sel))) {
        const r = el.getBoundingClientRect();
        if (!r.width || !el.offsetParent || el.closest('.hp')) continue;
        if (r.height < 47.5 || r.width < 47.5) out.push(`${el.tagName}.${el.className} ${Math.round(r.width)}×${Math.round(r.height)}`);
      }
      for (const el of Array.from(document.querySelectorAll<HTMLElement>('input:not([type=hidden]):not([type=radio]):not([type=checkbox]), textarea, select'))) {
        if (el.closest('.hp')) continue;
        if (parseFloat(getComputedStyle(el).fontSize) < 16) out.push(`${el.tagName} font ${getComputedStyle(el).fontSize}`);
      }
      return out;
    });
    expect(small).toEqual([]);
  });
}

test('the programmes submenu opens without JavaScript, and Escape closes it when script runs', async ({ browser }, info) => {
  const desktop = info.project.name === 'desktop';
  const ctx = await browser.newContext({ ...info.project.use, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await open(page, '/');
  // Desktop: "Chương trình" is a <details> in the bar; phone: the Menu <details> lists the group.
  await page.locator(desktop ? '.nav-desktop .sub summary' : '.menu summary').click();
  const panel = page.locator(desktop ? '.sub-panel' : '.menu-panel');
  for (const name of ['Tiếng Anh', 'Toán', 'Học online']) await expect(panel.getByRole('link', { name, exact: true })).toBeVisible();
  await expect(page.locator(desktop ? '.nav-desktop' : '.menu-panel').getByRole('link', { name: 'Lịch học và đăng ký' })).toBeVisible();
  await ctx.close();

  if (!desktop) return;
  const p2 = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await open(p2, '/');
  await p2.locator('.nav-desktop .sub summary').click();
  await expect(p2.locator('.sub-panel')).toBeVisible();
  await p2.keyboard.press('Escape');
  await expect(p2.locator('.sub-panel')).toBeHidden();
  await p2.close();
});

test('under 400 px the header shows "EN" and keeps "Nhắn Zalo" on one line', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile');
  await open(page, '/');
  await expect(page.locator('.site-header .lang-link')).toHaveText(/^EN\s*English$/);
  await expect(page.locator('.site-header .lang-link .short')).toBeVisible();
  const zalo = page.locator('.site-header .zalo');
  await expect(zalo).toHaveText('Nhắn Zalo');
  const box = await zalo.boundingBox();
  expect(box!.height).toBeLessThan(56);
});

test('unbulleted link lists start at the same left edge as their heading (visual-2-V7)', async ({ page }) => {
  for (const [path, list] of [['/ve-linglot', 'ul.links'], ['/en/about', 'ul.links']] as const) {
    await open(page, path);
    const [h, a] = await page.evaluate((sel) => {
      const ul = document.querySelector<HTMLElement>(sel)!;
      const heading = ul.parentElement!.querySelector('h2')!;
      return [heading.getBoundingClientRect().left, ul.querySelector('a')!.getBoundingClientRect().left];
    }, list);
    expect(Math.abs(a - h), `${path} ${list}`).toBeLessThan(1);
  }
});

test('the IELTS hero card fills its column (visual-2-V8)', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await open(page, '/tieng-anh/ielts');
  const [card, col] = await page.evaluate(() => {
    const c = document.querySelector<HTMLElement>('.hero-card')!;
    return [c.getBoundingClientRect().right, c.parentElement!.getBoundingClientRect().right];
  });
  expect(Math.abs(col - card)).toBeLessThan(1);
});

// Final review FE-2: from 1024 px the header is sticky, so an anchor target or a focused element
// that scrolls to the top must land below it, not under it (WCAG 2.2 AA 2.4.11).
test.describe('anchors and focus clear the sticky header', () => {
  test.beforeEach(async ({ page }, info) => {
    test.skip((info.project.use.viewport?.width ?? 0) < 1024, 'the header is sticky from 1024 px');
    await page.emulateMedia({ reducedMotion: 'reduce' });
  });
  const headerBottom = (page: import('@playwright/test').Page) =>
    page.evaluate(() => document.querySelector('.site-header')!.getBoundingClientRect().bottom);

  for (const [path, target] of [
    ['/lich-hoc#hoc-phi', '#hoc-phi'],
    ['/en/english#fees', '#fees'],
    ['/', '#dang-ky'],
  ] as const) {
    test(`${path}: the target's heading is below the header`, async ({ page }) => {
      await open(page, path.includes('#') ? path : `${path}${target}`);
      await page.waitForTimeout(100);
      const top = await page.evaluate((sel) => {
        const t = document.querySelector(sel)!;
        const h = t.matches('h1, h2, h3') ? t : t.querySelector('h2, h3') ?? t;
        return h.getBoundingClientRect().top;
      }, target);
      expect(top).toBeGreaterThanOrEqual(await headerBottom(page));
    });
  }

  test('a link focused above the screen scrolls to below the header', async ({ page }) => {
    await open(page, '/toan');
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const top = await page.evaluate(() => {
      const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('main a[href]')).filter((a) => a.offsetParent);
      const a = links[Math.floor(links.length / 3)];
      a.focus();
      return a.getBoundingClientRect().top;
    });
    expect(top).toBeGreaterThanOrEqual(await headerBottom(page));
  });
});

test('/thong-tin-phap-ly: a long email or company name wraps at 360 px instead of widening the page (D-039)', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile');
  await open(page, '/thong-tin-phap-ly');
  // The identity list appears only once the company fields are filled, so build one here with the
  // page's own scoped-style attribute and the longest values the centre might enter.
  const width = await page.evaluate(() => {
    const doc = document.querySelector<HTMLElement>('.doc')!;
    const scope = Array.from(doc.attributes).filter((a) => a.name.startsWith('data-astro-cid-'));
    const el = (tag: string, text = '') => {
      const e = document.createElement(tag);
      for (const a of scope) e.setAttribute(a.name, a.value);
      e.textContent = text;
      return e;
    };
    const dl = el('dl');
    for (const [k, v] of [
      ['Email', 'tuyensinh.linglotacademy.vinh@gmail.com'],
      ['Tên doanh nghiệp', 'CÔNG TY TNHH GIÁO DỤC VÀ ĐÀO TẠO NGOẠI NGỮ LINGLOT ACADEMY'],
      ['Nơi cấp đăng ký kinh doanh', 'Sở Kế hoạch và Đầu tư tỉnh Nghệ An'],
    ]) dl.append(el('dt', k), el('dd', v));
    doc.querySelector('h2')!.after(dl);
    return window.innerWidth;
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});

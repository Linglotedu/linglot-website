// Draws the two default Open Graph images (1200×630 PNG): the logo and the headline on paper.
// Run by hand only when the headline changes, with Playwright available, for example:
//   npm i --no-save playwright && npx playwright install chromium && node scripts/og/make-og.mjs
// The PNGs are committed in src/assets/img/; the site build never runs this (see D-008).
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const font = (sub, w) =>
  `url(data:font/woff2;base64,${readFileSync(join(root, `src/assets/fonts/be-vietnam-pro-${sub}-${w}-normal.woff2`)).toString('base64')})`;
const faces = ['latin', 'vietnamese']
  .flatMap((sub) => [400, 800].map((w) => `@font-face{font-family:B;font-weight:${w};src:${font(sub, w)};${sub === 'vietnamese' ? 'unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9;' : ''}}`))
  .join('');
const logo = readFileSync(join(root, 'src/assets/img/linglot-lockup.svg'), 'utf8');

const cards = {
  vi: { h: 'Lớp online nhỏ, một thầy cô theo con <mark>suốt khóa</mark>', sub: 'Tiếng Anh & Toán · lớp 6–12 · linglot.vn' },
  en: { h: 'Small live online classes. One teacher, <mark>all course long</mark>.', sub: 'English & Maths · grades 6–12 · linglot.vn' },
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const [lang, c] of Object.entries(cards)) {
  await page.setContent(`<!doctype html><html lang="${lang}"><style>${faces}
    *{margin:0;box-sizing:border-box}
    body{width:1200px;height:630px;background:#FFF7E8;font-family:B;color:#14213D;padding:72px 80px;display:flex;flex-direction:column;justify-content:space-between}
    .logo svg{height:84px;width:auto}
    h1{font-weight:800;font-size:70px;line-height:1.18;letter-spacing:-0.01em;max-width:960px}
    mark{background:none;color:inherit;text-decoration:underline 0.26em #FBA82E;text-underline-offset:-0.08em;text-decoration-skip-ink:none}
    p{font-size:30px;color:#034090;font-weight:400}
  </style><div class="logo">${logo}</div><h1>${c.h}</h1><p>${c.sub}</p></html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(root, `src/assets/img/og-${lang}.png`) });
}
await browser.close();

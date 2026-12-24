// Draws every Linglot brand asset from one source: the two-bubble mark below and Be Vietnam Pro.
//
//   src/assets/brand/*.svg       logo variants (docs/brand.md says when to use each)
//   public/favicon.svg, favicon.ico (16/32/48), apple-touch-icon.png, icon-192.png, icon-512.png
//   public/site.webmanifest
//   public/og/*.png              Open Graph cards, 1200×630
//
// Run by hand only when the logo, a headline or a result figure on the cards changes. Playwright
// and opentype.js are not project dependencies; install them for the run without saving:
//   npm i --no-save playwright@1.66.1 opentype.js@1.3.4 && npx playwright install chromium
//   node scripts/make-brand-assets.mjs            (add --sheet to also write a contact sheet)
// Commit the outputs. The site build never runs this script (D-008, D-009).
import { chromium } from 'playwright';
import opentype from 'opentype.js';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { resultSchema, totalsSchema } from '../src/content/schemas.ts';
import { statsFrom } from '../src/content/totals.ts';

const root = process.cwd();
const out = (p) => join(root, p);
const C = { blue: '#034090', amber: '#FBA82E', amberDark: '#9A5B00', white: '#FFFFFF', ink: '#14213D', onBlueSoft: '#C9D2E3' };

// ---------------------------------------------------------------------------------------------
// The mark, redrawn against the original logo (src/assets/img/linglot-logo-original.jpg) at
// 3× scale: the blue "L" bubble with its tail down-left and the curved underside the foot of the
// L sits on, and the amber bubble with its tail flaring down-right. Units: original pixels.
const MARK_BLUE =
  'M180 5.2V298q0 18 18 18h102c9 0 15 6 15 15 0 21-45 35-93 37-37 2-68-3-96-13-16 13-44 32-87 41q-9 2-7-6C40 365 52 345 55 322Q55 312 50 304A181 181 0 0 1 171-3.8q9 0 9 9Z';
const MARK_AMBER =
  'M232 85q0-9 9-9.9A157 157 0 0 1 375.7 319c3 14 10 44 25 69q3 8-5 8c-28-4-52-12-72-27q-6-5-2-12c6-10 15-18 15-32V290q0-18-18-18h-74q-12 0-12-12Z';

const TONES = {
  colour: { l: C.blue, bubble: C.amber, word: C.blue, academy: C.amberDark },
  blue: { l: C.blue, bubble: C.blue, word: C.blue, academy: C.blue },
  white: { l: C.white, bubble: C.amber, word: C.white, academy: C.amber },
};

// ---------------------------------------------------------------------------------------------
// Fonts: WOFF from @fontsource (opentype.js reads WOFF, not WOFF2).
const fontDir = out('node_modules/@fontsource/be-vietnam-pro/files/');
const loadFont = (w) => {
  const b = readFileSync(`${fontDir}be-vietnam-pro-latin-${w}-normal.woff`);
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};
const WORD = loadFont(700);
const CAPS = loadFont(600);

const n2 = (v) => +v.toFixed(2);

/** "Linglot" as one path, left ink edge at x, baseline at y. Returns d, ink box. */
function wordmark(x, y, size) {
  const probe = WORD.getPath('Linglot', 0, 0, size).getBoundingBox();
  const p = WORD.getPath('Linglot', x - probe.x1, y, size);
  return { d: p.toPathData(2), w: probe.x2 - probe.x1, top: y + probe.y1, bottom: y + probe.y2 };
}

/** "ACADEMY" tracked so its ink spans exactly `width`, starting at ink x. */
function academy(x, y, size, width) {
  const glyphs = [...'ACADEMY'].map((c) => CAPS.charToGlyph(c));
  const scale = size / CAPS.unitsPerEm;
  const first = glyphs[0].getPath(0, 0, size).getBoundingBox();
  const last = glyphs.at(-1).getPath(0, 0, size).getBoundingBox();
  let natural = glyphs.reduce((s, g) => s + g.advanceWidth * scale, 0);
  natural -= first.x1 + (glyphs.at(-1).advanceWidth * scale - last.x2);
  const track = (width - natural) / (glyphs.length - 1);
  let pen = x - first.x1;
  let d = '';
  for (const g of glyphs) {
    d += g.getPath(pen, y, size).toPathData(2);
    pen += g.advanceWidth * scale + track;
  }
  const cap = CAPS.tables.os2.sCapHeight * scale;
  return { d, track: track / size, top: y - cap };
}

// The mark's ink box, measured once in the browser (getBBox) and passed in.
let MB;

function markGroup(tone, x, y, h) {
  const s = h / MB.height;
  const t = TONES[tone];
  return `<g transform="translate(${n2(x)} ${n2(y)}) scale(${+s.toFixed(5)}) translate(${n2(-MB.x)} ${n2(-MB.y)})"><path fill="${t.l}" d="${MARK_BLUE}"/><path fill="${t.bubble}" d="${MARK_AMBER}"/></g>`;
}

const svgDoc = (w, h, inner) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n2(w)} ${n2(h)}" role="img" aria-label="Linglot Academy">${inner}</svg>\n`;

/** The mark alone, on a tight box with a 2% margin. */
function markSvg(tone) {
  const pad = MB.height * 0.02;
  const t = TONES[tone];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${n2(MB.x - pad)} ${n2(MB.y - pad)} ${n2(MB.width + 2 * pad)} ${n2(MB.height + 2 * pad)}" role="img" aria-label="Linglot Academy"><path fill="${t.l}" d="${MARK_BLUE}"/><path fill="${t.bubble}" d="${MARK_AMBER}"/></svg>\n`;
}

// Horizontal lockup, mark 100 units tall. The wordmark block ("Linglot" ascender to the ACADEMY
// baseline) is centred on the bubbles' body, which ends at the underside of the L (the tails
// hang below it), so the words sit level with what the eye reads as the mark.
const H = { mark: 100, gap: 21, word: 64, caps: 27, lineGap: 9 };
function horizontal(tone) {
  const t = TONES[tone];
  const markW = (MB.width / MB.height) * H.mark;
  const x0 = markW + H.gap;
  const probe = wordmark(0, 0, H.word);
  const asc = -probe.top; // 'L' and 'l' height above the baseline
  const desc = probe.bottom; // 'g' below it
  const cap = CAPS.tables.os2.sCapHeight * (H.caps / CAPS.unitsPerEm);
  const block = asc + desc + H.lineGap + cap;
  const body = ((368 - MB.y) / MB.height) * H.mark; // underside of the L bubble
  const top = (body - block) / 2;
  const w = wordmark(x0, top + asc, H.word);
  const a = academy(x0, top + asc + desc + H.lineGap + cap, H.caps, w.w);
  const W = x0 + w.w + 1;
  return {
    svg: svgDoc(W, H.mark, `${markGroup(tone, 0, 0, H.mark)}<path fill="${t.word}" d="${w.d}"/><path fill="${t.academy}" d="${a.d}"/>`),
    w: W,
    h: H.mark,
    track: a.track,
  };
}

// Stacked lockup, mirroring the original: mark centred above "Linglot", ACADEMY centred below,
// narrower than the word, as in the original artwork.
const S = { mark: 118, gap: 22, word: 66, caps: 21, lineGap: 11, academyWidth: 0.82 };
function stacked(tone) {
  const t = TONES[tone];
  const probe = wordmark(0, 0, S.word);
  const asc = -probe.top;
  const desc = probe.bottom;
  const W = probe.w + 2;
  const markW = (MB.width / MB.height) * S.mark;
  const base1 = S.mark + S.gap + asc;
  const w = wordmark((W - probe.w) / 2, base1, S.word);
  const cap = CAPS.tables.os2.sCapHeight * (S.caps / CAPS.unitsPerEm);
  const aw = probe.w * S.academyWidth;
  const base2 = base1 + desc + S.lineGap + cap;
  const a = academy((W - aw) / 2, base2, S.caps, aw);
  const Ht = base2 + 1;
  return svgDoc(W, Ht, `${markGroup(tone, (W - markW) / 2, 0, S.mark)}<path fill="${t.word}" d="${w.d}"/><path fill="${t.academy}" d="${a.d}"/>`);
}

// Favicon: the mark on a square, the blue bubble turning white on a dark browser theme.
function faviconSvg() {
  const side = Math.max(MB.width, MB.height) * 1.04;
  const x = MB.x - (side - MB.width) / 2;
  const y = MB.y - (side - MB.height) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${n2(x)} ${n2(y)} ${n2(side)} ${n2(side)}"><style>@media (prefers-color-scheme:dark){.l{fill:#FFFFFF}}</style><path class="l" fill="${C.blue}" d="${MARK_BLUE}"/><path fill="${C.amber}" d="${MARK_AMBER}"/></svg>\n`;
}

/** An .ico holding PNG images (Windows Vista and every current browser read these). */
function ico(pngs) {
  const head = Buffer.alloc(6 + 16 * pngs.length);
  head.writeUInt16LE(0, 0);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(pngs.length, 4);
  let offset = head.length;
  pngs.forEach(({ size, buf }, i) => {
    const e = 6 + i * 16;
    head[e] = size >= 256 ? 0 : size;
    head[e + 1] = size >= 256 ? 0 : size;
    head.writeUInt16LE(1, e + 4); // colour planes
    head.writeUInt16LE(32, e + 6); // bits per pixel
    head.writeUInt32LE(buf.length, e + 8);
    head.writeUInt32LE(offset, e + 12);
    offset += buf.length;
  });
  return Buffer.concat([head, ...pngs.map((p) => p.buf)]);
}

// ---------------------------------------------------------------------------------------------
// Open Graph cards: Linglot Blue field, reversed lockup, white Be Vietnam Pro, one amber stroke.
const font = (sub, w) =>
  `url(data:font/woff2;base64,${readFileSync(`${fontDir}be-vietnam-pro-${sub}-${w}-normal.woff2`).toString('base64')})`;
const VI_RANGE =
  'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9';
const faces = ['latin', 'vietnamese']
  .flatMap((sub) =>
    [400, 600, 800].map(
      (w) => `@font-face{font-family:B;font-weight:${w};src:${font(sub, w)};${sub === 'vietnamese' ? `unicode-range:${VI_RANGE};` : ''}}`,
    ),
  )
  .join('');
const tokens = readFileSync(out('src/styles/tokens.css'), 'utf8');
const stroke = tokens.match(/--hl-stroke:\s*(url\("[^"]+"\))/)[1];

const yaml = (p) => parse(readFileSync(out(p), 'utf8'));
const results = readdirSync(out('src/content/results')).map((f) => resultSchema.parse(yaml(`src/content/results/${f}`)));
// The same figures as the site's own strip (src/lib/totals.ts), in the order of the card.
const stats = statsFrom(totalsSchema.parse(yaml('src/content/settings/totals.yaml')), results);
const statOrder = ['ielts', 'hsg-toan', 'hsg-anh'];

const cards = {
  'linglot-vi': {
    lang: 'vi',
    h: 'Tiếng Anh và Toán lớp 6–12, online và tại Vinh',
    sub: 'linglot.vn',
  },
  'linglot-en': {
    lang: 'en',
    h: 'English and Maths for grades 6–12, online and in Vinh',
    sub: 'linglot.vn',
  },
  'results-vi': { lang: 'vi', results: true, eyebrow: 'Thành tích nổi bật của học sinh Linglot', sub: 'linglot.vn/thanh-tich' },
  'results-en': { lang: 'en', results: true, eyebrow: 'Notable Linglot student results', sub: 'linglot.vn/en/results' },
};

function cardHtml(c, lockupWhite) {
  const body = c.results
    ? `<p class="eyebrow">${c.eyebrow}</p>
       <ul class="stats">${statOrder
         .map((k) => stats.find((s) => s.key === k))
         .filter(Boolean)
         .map((s) => `<li><span class="num"><mark>${s.value}</mark></span><span class="lab">${s.label[c.lang]}</span><span class="per">${s.period}</span></li>`)
         .join('')}</ul>`
    : `<h1>${c.h}</h1>`;
  return `<!doctype html><html lang="${c.lang}"><meta charset="utf-8"><style>${faces}
    *{margin:0;padding:0;box-sizing:border-box}
    body{width:1200px;height:630px;overflow:hidden;background:${C.blue};color:${C.white};font-family:B;
      padding:64px 80px 60px;display:flex;flex-direction:column;justify-content:space-between;position:relative}
    .logo svg{height:76px;width:auto;display:block}
    h1{font-weight:800;font-size:68px;line-height:1.2;letter-spacing:-0.012em;max-width:980px}
    mark{color:inherit;background:${stroke} no-repeat 0 100%/100% 0.3em;padding:0 0.06em 0.16em;margin:0 -0.06em;
      -webkit-box-decoration-break:clone;box-decoration-break:clone}
    p.sub{font-size:28px;font-weight:400;color:${C.onBlueSoft}}
    .eyebrow{font-size:30px;font-weight:600;color:${C.onBlueSoft};margin-bottom:22px}
    .stats{list-style:none;display:grid;grid-template-columns:repeat(3,1fr);column-gap:40px}
    .stats li{display:flex;flex-direction:column;align-items:flex-start;gap:16px;max-width:300px}
    .num{font-size:128px;font-weight:800;line-height:1.1;letter-spacing:-0.03em;font-variant-numeric:tabular-nums}
    .num mark{display:inline-block;background-size:100% 0.2em;padding:0 0.05em 0.14em;margin:0 -0.05em}
    .lab{font-size:28px;font-weight:600;line-height:1.3}
    .per{font-size:24px;font-weight:400;color:${C.onBlueSoft};margin-top:-8px;font-variant-numeric:tabular-nums}
  </style><div class="logo">${lockupWhite}</div><div>${body}</div><p class="sub">${c.sub}</p></html>`;
}

// ---------------------------------------------------------------------------------------------
const browser = await chromium.launch();
const page = await browser.newPage();

MB = await page.evaluate(
  ([a, b]) => {
    document.body.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg"><g id="g"><path d="${a}"/><path d="${b}"/></g></svg>`;
    const r = document.getElementById('g').getBBox();
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  },
  [MARK_BLUE, MARK_AMBER],
);

mkdirSync(out('src/assets/brand'), { recursive: true });
mkdirSync(out('public/og'), { recursive: true });
const files = {
  'linglot-mark.svg': markSvg('colour'),
  'linglot-mark-white.svg': markSvg('white'),
  'linglot-lockup-horizontal.svg': horizontal('colour').svg,
  'linglot-lockup-horizontal-blue.svg': horizontal('blue').svg,
  'linglot-lockup-horizontal-white.svg': horizontal('white').svg,
  'linglot-lockup-stacked.svg': stacked('colour'),
};
for (const [f, svg] of Object.entries(files)) writeFileSync(out(`src/assets/brand/${f}`), svg);
const fav = faviconSvg();
writeFileSync(out('public/favicon.svg'), fav);

/** Renders an SVG string to a square PNG of `size`, on `bg` (transparent if none), mark at `fill`. */
async function png(svg, size, { bg, fill = 1 } = {}) {
  // A large viewport and a clip: Chromium will not lay out a page narrower than about 100 px.
  await page.setViewportSize({ width: 600, height: 600 });
  const inner = Math.round(size * fill);
  await page.setContent(
    `<html><body style="margin:0;width:${size}px;height:${size}px;display:grid;place-items:center;background:${bg ?? 'transparent'}">
     <div style="width:${inner}px;height:${inner}px">${svg.replace('<svg ', '<svg width="100%" height="100%" ')}</div></body></html>`,
  );
  return page.screenshot({ omitBackground: !bg, type: 'png', clip: { x: 0, y: 0, width: size, height: size } });
}

const icoPngs = [];
for (const size of [16, 32, 48]) icoPngs.push({ size, buf: await png(fav.replace(/<style>.*<\/style>/, ''), size) });
writeFileSync(out('public/favicon.ico'), ico(icoPngs));
// Home-screen icons: the colour mark on white, inside the 80% safe zone that launchers mask to.
writeFileSync(out('public/apple-touch-icon.png'), await png(fav, 180, { bg: C.white, fill: 0.72 }));
writeFileSync(out('public/icon-192.png'), await png(fav, 192, { bg: C.white, fill: 0.62 }));
writeFileSync(out('public/icon-512.png'), await png(fav, 512, { bg: C.white, fill: 0.62 }));
writeFileSync(
  out('public/site.webmanifest'),
  JSON.stringify(
    {
      name: 'Linglot Academy',
      short_name: 'Linglot',
      lang: 'vi',
      start_url: '/',
      display: 'browser',
      background_color: C.white,
      theme_color: C.blue,
      icons: [
        { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    null,
    2,
  ) + '\n',
);

await page.setViewportSize({ width: 1200, height: 630 });
const white = files['linglot-lockup-horizontal-white.svg'];
for (const [name, c] of Object.entries(cards)) {
  await page.setContent(cardHtml(c, white));
  await page.evaluate(() => document.fonts.ready);
  writeFileSync(out(`public/og/${name}.png`), await page.screenshot({ type: 'png' }));
}

// Contact sheet of every variant, for review (not committed to the site).
if (process.argv.includes('--sheet')) {
  const dir = process.argv[process.argv.indexOf('--sheet') + 1] ?? '.';
  const img = (svg, h) => svg.replace('<svg ', `<svg height="${h}" style="display:block;width:auto" `);
  const b64 = (buf) => `data:image/png;base64,${buf.toString('base64')}`;
  const cell = (label, html, bg) =>
    `<figure style="background:${bg};padding:28px;border-radius:16px;display:flex;flex-direction:column;gap:14px;align-items:flex-start;margin:0">${html}<figcaption style="font:600 13px B;color:${bg === C.white || bg === '#FFF7E8' ? C.ink : C.white}">${label}</figcaption></figure>`;
  const H = files['linglot-lockup-horizontal.svg'];
  const sheet = `<!doctype html><html><meta charset="utf-8"><style>${faces} body{margin:0;padding:32px;background:#EEF1F6;font-family:B}
    .g{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;align-items:start} img{flex:none}</style>
    <div class="g">
    ${cell('Horizontal · colour · on white', img(H, 88), C.white)}
    ${cell('Horizontal · colour · on paper', img(H, 88), '#FFF7E8')}
    ${cell('Horizontal · white (reversed) · on Linglot Blue', img(white, 88), C.blue)}
    ${cell('Horizontal · one colour blue', img(files['linglot-lockup-horizontal-blue.svg'], 88), C.white)}
    ${cell('Horizontal · white · on ink', img(white, 88), C.ink)}
    ${cell('Stacked · colour', img(files['linglot-lockup-stacked.svg'], 220), C.white)}
    ${cell('Mark · colour', img(files['linglot-mark.svg'], 120), C.white)}
    ${cell('Mark · white · on Linglot Blue', img(files['linglot-mark-white.svg'], 120), C.blue)}
    ${cell('Header sizes: 46 / 38 / 34 px', [46, 38, 34].map((h) => img(H, h)).join(''), C.white)}
    ${cell('Favicon 16 / 32 / 48 · touch icon 180', `<div style="display:flex;flex-wrap:wrap;gap:14px;align-items:end">${icoPngs.map((p) => `<img src="${b64(p.buf)}" width="${p.size}">`).join('')}<img src="${b64(readFileSync(out('public/apple-touch-icon.png')))}" width="90" style="border-radius:20px;box-shadow:0 1px 4px #0003"></div>`, C.white)}
    ${cell('Favicon at 16 px, ×4 (pixels)', `<div style="display:flex;flex-wrap:wrap;gap:14px">${icoPngs.map((p) => `<img src="${b64(p.buf)}" width="${p.size * 4}" style="image-rendering:pixelated">`).join('')}</div>`, C.white)}
    </div></html>`;
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.setContent(sheet);
  await page.evaluate(() => document.fonts.ready);
  mkdirSync(dir, { recursive: true });
  await page.screenshot({ path: join(dir, 'logo-contact-sheet.png'), fullPage: true });
}

await browser.close();
console.log('mark box', MB, 'horizontal', horizontal('colour').w.toFixed(1), '× 100, ACADEMY tracking', horizontal('colour').track.toFixed(3), 'em');

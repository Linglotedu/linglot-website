# Linglot brand sheet

The logo, colours and type for the website and anything printed or shared from it. The files live
in `src/assets/brand/`; `scripts/make-brand-assets.mjs` draws all of them, the favicons and the
share cards from one source, so change the logo there and re-run it, never by hand-editing a file.

## The logo

Two speech bubbles: a blue one shaped as the letter L, and an amber one answering it. The wordmark
"Linglot" is Be Vietnam Pro Bold, and "ACADEMY" is Be Vietnam Pro SemiBold in capitals, letter-spaced
to the exact width of "Linglot". All lettering is converted to outlines, so the logo looks the same
everywhere and never waits for a font.

The mark was redrawn in December 2026 by overlaying it on the original artwork at three times its
size: the underside of the L is a curve, not a flat bar, and the amber tail flares under the foot of
the L, as in the original.

| File | Use it for |
| --- | --- |
| `linglot-lockup-horizontal.svg` | The default. Site header, documents, anything on white or paper. |
| `linglot-lockup-stacked.svg` | Square or tall spaces: certificates, posters, profile pictures with room for words, the front of a printed flyer. |
| `linglot-mark.svg` | Where the name is already written next to it, or the space is too small for words: favicon, app icon, a watermark corner. |
| `linglot-lockup-horizontal-blue.svg` | One-colour printing: stamps, embroidery, a single-ink photocopy. |
| `linglot-lockup-horizontal-white.svg` | Reversed, on Linglot Blue: the site footer, the share cards, blue banners. |
| `linglot-mark-white.svg` | The mark alone on Linglot Blue. |

The reversed versions keep the amber bubble and amber "ACADEMY": amber on blue passes contrast
(5.0 : 1), amber on white does not. On the site the reversed logo appears only inside an element
marked `data-surface="blue"`, and a test fails the build if it is used anywhere else.

In the site code, use the `Logo` component rather than the files:
`<Logo lang={lang} />`, `<Logo lang={lang} variant="mark" />`, `<Logo lang={lang} tone="white" />`.

### Clear space

Keep empty space around the logo at least the height of the blue bubble's tail (about a sixth of the
mark's height) on every side. Nothing else, not text, an edge or a photo detail, goes inside it.

### Minimum sizes

- Mark: 24 px tall on screen, 8 mm in print. Below that use the favicon files, which are drawn for it.
- Horizontal lockup: 120 px wide on screen (about 35 px tall), 35 mm in print. Below that,
  "ACADEMY" stops being readable: use the mark alone.
- Stacked lockup: 80 px wide on screen, 25 mm in print.

### Don't

- Don't recolour the logo or swap the two bubble colours. Use only the six files above.
- Don't stretch, squash, rotate, outline or crop it.
- Don't add shadows, glows, gradients or any other effect.
- Don't set amber text on white or paper: amber is a fill. Amber-coloured text on a light background
  is amber-dark `#9A5B00`.
- Don't put the colour logo on a photo or on blue; use the white version on blue, and a white panel
  behind the colour logo on a busy photo.
- Don't retype "Linglot Academy" in another font next to the mark to make a new lockup.

## Colour

| Name | Hex | Use |
| --- | --- | --- |
| Linglot Blue | `#034090` | Primary buttons (white text), links, headings, the footer band, share cards |
| Amber | `#FBA82E` | Fills only: the highlighter stroke, achievement chips, the second bubble |
| Amber-dark | `#9A5B00` | Amber-coloured text on white or paper, "ACADEMY" in the colour logo |
| Ink | `#14213D` | Body text |
| Paper | `#FFF7E8` | Alternate section background |
| Blue tint | `#E7EEF9` | Information panels |
| Maths teal | `#0F6E6E` | Marks Maths content, so the two subjects can be told apart |
| On blue | `#FFFFFF`, soft `#D3DDF0` | Text on Linglot Blue |

About three quarters of any page is white or paper, a sixth or so blue, and one twentieth or less
amber. No gradients, no purple.

Contrast pairs in use (WCAG 2.2; AA needs 4.5 : 1 for text, tested in `tests/unit/tokens.test.ts`):

| Foreground on background | Ratio |
| --- | --- |
| White on Linglot Blue | 9.8 : 1 |
| Ink on white | 16.0 : 1 |
| Ink on paper | 15.0 : 1 |
| Linglot Blue on white | 9.8 : 1 |
| Amber-dark on white | 5.4 : 1 |
| Ink on amber (highlighter, chips) | 8.2 : 1 |
| Amber on Linglot Blue (logo only) | 5.0 : 1 |
| Soft text `#D3DDF0` on Linglot Blue | 7.2 : 1 |
| Amber on white | 2.0 : 1, never for text |

## Type

Be Vietnam Pro for everything, made for Vietnamese and its stacked accents. On the site: 400 for
text, 600 for labels and buttons, 800 for headings and result figures. The logo's wordmark uses 700
and 600, but as outlines, so the site never loads those weights for it.

| Step | Mobile (360 px) | Desktop (1280 px) | Used for |
| --- | --- | --- | --- |
| −1 | 14.2 px | 14.4 px | captions, chips, footer |
| 0 | 17 px | 18 px | body text, line height 1.6 |
| 1 | 20.4 px | 22.5 px | lead paragraphs, card titles |
| 2 | 24.5 px | 28.1 px | small headings |
| 3 | 29.4 px | 35.2 px | section headings |
| 4 | 35.3 px | 43.9 px | page headings |
| 5 | 42.3 px | 54.9 px | result figures |

Headings keep a line height of at least 1.2 so accents such as "Ố" or "Ầ" never clip.
Long headings are never set in capitals.

## Signature elements

The only decoration the site uses:

1. **The results wall:** big result figures with the amber highlighter under them.
2. **Speech-bubble frames**, taken from the L bubble, around teacher portraits and quotes. Never
   around other companies' logos.
3. **The amber highlighter stroke**, under at most one phrase per section.

Class codes (B1.7, Toán 9.1) are never shown: they are the names of classes now running, not levels a
parent can choose (D-057). Pages name the Cambridge level (A2 to C1) or the school grade.

## Share cards and icons

- Share cards (`public/og/`): 1200 × 630 PNG on Linglot Blue with the reversed logo. `linglot-vi`
  and `linglot-en` carry the home headline; `results-vi` and `results-en` carry the result figures
  from `src/content/settings/totals.yaml`, read when the script runs. When a figure changes, re-run the
  script so the card and the site agree.
- Favicons (`public/`): `favicon.svg` (its blue bubble turns white in a dark browser theme),
  `favicon.ico` (16, 32, 48 px), `apple-touch-icon.png` (180 px), `icon-192.png` and `icon-512.png`
  for `site.webmanifest`. The icons put the colour mark on white inside the safe zone that phones
  crop to a circle or rounded square.

To redraw everything:

```sh
npm i --no-save playwright@1.66.1 opentype.js@1.3.4 && npx playwright install chromium
node scripts/make-brand-assets.mjs --sheet <folder for a contact sheet>
```

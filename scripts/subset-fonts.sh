#!/usr/bin/env bash
# Rebuilds the three self-hosted Be Vietnam Pro files in src/assets/fonts (D-024): one WOFF2 per
# weight (400, 600, 800) holding the latin and the Vietnamese letters together, so a heading never
# paints half in the web font and half in the fallback while a second subset file is in flight.
# Needs Python with fonttools and brotli (pip install fonttools brotli) and the OFL TTFs from
# https://github.com/google/fonts/tree/main/ofl/bevietnampro in the folder given as $1.
# The unicode list is the union of the Google Fonts `latin` and `vietnamese` ranges; keep it in step
# with the unicode-range in src/styles/base.css.
set -euo pipefail
SRC=${1:?usage: scripts/subset-fonts.sh <folder with BeVietnamPro-*.ttf>}
OUT="$(dirname "$0")/../src/assets/fonts"
U="U+0000-00FF,U+0102-0103,U+0110-0111,U+0128-0129,U+0131,U+0152-0153,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+2000-206F,U+20AB-20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
for pair in "Regular 400" "SemiBold 600" "ExtraBold 800"; do
  set -- $pair
  pyftsubset "$SRC/BeVietnamPro-$1.ttf" --unicodes="$U" --flavor=woff2 --layout-features='*' \
    --output-file="$OUT/be-vietnam-pro-latin-vietnamese-$2-normal.woff2"
done

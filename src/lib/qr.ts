/**
 * A QR code drawn at build time as one SVG path (no runtime script, no image request). Used for
 * the desktop Zalo QR (spec §8.1): a parent on a laptop scans it with the Zalo app on their phone.
 */
import qrcode from 'qrcode-generator';

export interface QrSvg {
  /** The exact text the code encodes. */
  text: string;
  /** Modules per side, including the 4-module quiet zone on each side. */
  size: number;
  /** One path of 1×1 module runs, in module units, for a viewBox of `0 0 size size`. */
  path: string;
}

const QUIET = 4;

export function qrSvg(text: string): QrSvg {
  const qr = qrcode(0, 'M');
  qr.addData(text, 'Byte');
  qr.make();
  const n = qr.getModuleCount();
  let path = '';
  for (let r = 0; r < n; r++) {
    let c = 0;
    while (c < n) {
      if (!qr.isDark(r, c)) {
        c++;
        continue;
      }
      const start = c;
      while (c < n && qr.isDark(r, c)) c++;
      path += `M${start + QUIET} ${r + QUIET}h${c - start}v1h-${c - start}z`;
    }
  }
  return { text, size: n + QUIET * 2, path };
}

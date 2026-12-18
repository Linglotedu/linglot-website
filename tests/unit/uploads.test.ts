/**
 * Uploaded images deploy without review (D-016), so an upload must not be able to carry script
 * (final review SEC2-1). Astro copies an SVG source to dist/_astro unchanged, and an SVG opened on
 * its own address runs its <script> on linglot.vn. Every file in src/assets/uploads must be a raster
 * image, by extension and by its first bytes (Astro sniffs the contents, not the name).
 * tests/dist/pages.test.ts checks the built files the same way.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { rasterKind } from '../../scripts/raster';

const DIR = 'src/assets/uploads';

describe('uploads are raster images only (SEC2-1)', () => {
  it('every uploaded file is a JPEG, PNG, WebP or AVIF, by extension and by content', () => {
    for (const f of readdirSync(DIR)) {
      if (f === '.gitkeep') continue;
      const ext = f.toLowerCase().match(/\.(jpe?g|png|webp|avif)$/)?.[1];
      expect(ext, `${f}: chỉ tải lên ảnh .jpg, .png, .webp hoặc .avif`).toBeTruthy();
      const kind = rasterKind(readFileSync(join(DIR, f)));
      expect(kind, `${f}: nội dung không phải ảnh ${ext}`).toBe(ext === 'jpeg' ? 'jpg' : ext);
    }
  });

  it('recognises raster images by their first bytes and refuses SVG and HTML', () => {
    const b = (...x: number[]) => Buffer.from(x);
    expect(rasterKind(b(0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0))).toBe('jpg');
    expect(rasterKind(b(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0))).toBe('png');
    expect(rasterKind(Buffer.concat([Buffer.from('RIFF'), b(1, 2, 3, 4), Buffer.from('WEBPVP8 ')]))).toBe('webp');
    expect(rasterKind(Buffer.concat([b(0, 0, 0, 0x1c), Buffer.from('ftypavif'), b(0, 0, 0, 0)]))).toBe('avif');
    expect(rasterKind(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'))).toBeNull();
    expect(rasterKind(Buffer.from('<?xml version="1.0"?><svg/>'))).toBeNull();
    expect(rasterKind(Buffer.from('<!doctype html><script>1</script>'))).toBeNull();
    expect(rasterKind(Buffer.concat([Buffer.from('RIFF'), b(1, 2, 3, 4), Buffer.from('WAVEfmt ')]))).toBeNull();
  });
});

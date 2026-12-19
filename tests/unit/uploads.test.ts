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
/**
 * The names the deploy classifier counts as content (deploy.yml CONTENT_PATHS): lower case, no
 * accents, a lower-case extension. Any other name passes the build but waits for Tri's approval with
 * no message, so verify says it first (final review DEPLOY5-5).
 */
const UPLOAD_NAME = /^[a-z0-9][a-z0-9._-]*\.(jpe?g|png|webp|avif)$/;
const nameProblem = (f: string) =>
  UPLOAD_NAME.test(f)
    ? null
    : `${f}: đổi tên ảnh thành chữ thường, không dấu, nối bằng gạch ngang, đuôi .jpg, .png, .webp hoặc .avif viết thường (ví dụ nguyen-minh-anh.webp)`;

describe('uploads are raster images only (SEC2-1)', () => {
  it('every uploaded file is a JPEG, PNG, WebP or AVIF, by extension and by content', () => {
    for (const f of readdirSync(DIR)) {
      if (f === '.gitkeep') continue;
      const ext = f.toLowerCase().match(/\.(jpe?g|png|webp|avif)$/)?.[1];
      expect(ext, `${f}: chỉ tải lên ảnh .jpg, .png, .webp hoặc .avif`).toBeTruthy();
      expect(nameProblem(f)).toBeNull();
      const kind = rasterKind(readFileSync(join(DIR, f)));
      expect(kind, `${f}: nội dung không phải ảnh ${ext}`).toBe(ext === 'jpeg' ? 'jpg' : ext);
    }
  });

  it('accepts only the file names the deploy classifier counts as content (DEPLOY5-5)', () => {
    for (const ok of ['nguyen-minh-anh.webp', 'img_2031.jpg', 'a1.jpeg', 'x.png', 'y.avif']) expect(nameProblem(ok), ok).toBeNull();
    for (const bad of ['IMG_2031.JPG', 'anh.Webp', 'Nguyễn Minh Anh.jpg', 'nguyen minh anh.png', 'ảnh.webp', '.hidden.png'])
      expect(nameProblem(bad), bad).toMatch(/đổi tên ảnh/);
    // The same names match the classifier's pattern for uploads.
    const deploy = readFileSync('.github/workflows/deploy.yml', 'utf8');
    const pattern = deploy.match(/CONTENT_PATHS: '([^']+)'/)![1];
    const classifier = new RegExp(pattern);
    for (const ok of ['nguyen-minh-anh.webp', 'img_2031.jpg', 'a1.jpeg']) expect(classifier.test(`src/assets/uploads/${ok}`), ok).toBe(true);
    expect(classifier.test('src/assets/uploads/IMG_2031.JPG')).toBe(false);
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

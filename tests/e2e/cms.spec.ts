import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { parse } from 'yaml';
import { openEditor, SITE } from './editor';

const { version } = JSON.parse(readFileSync('node_modules/@sveltia/cms/package.json', 'utf8'));

// The editor may still be loading a file when a test ends.
test.afterEach(({ page }) => page.unrouteAll({ behavior: 'ignoreErrors' }));

test('the CMS loads from this site in Vietnamese, under its own CSP, with nothing blocked', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile' && info.project.name !== 'desktop');
  const { broken } = await openEditor(page);
  // Signed out, in a browser that kept Sveltia's words from an earlier visit, before ours were added.
  const words = JSON.stringify({ _locale: 'vi', _version: version, create: 'Tạo mới' });
  await page.addInitScript((kept) => {
    localStorage.clear();
    localStorage.setItem('sveltia-cms.locale', kept);
  }, words);
  const res = await page.goto(`${SITE}/admin/cms/`);
  expect(res?.status()).toBe(200);
  expect(res?.headers()['x-robots-tag']).toContain('noindex');
  expect(res?.headers()['content-security-policy']).toContain("script-src 'self';");
  // The sign-in screen, with one way in, in Vietnamese because the browser asks for vi-VN.
  await expect(page.getByRole('button')).toHaveText([/Đăng nhập bằng/], { timeout: 20_000 });
  expect(broken).toEqual([]);
});

test('/admin and /admin/ go to the CMS (D-037)', async ({ request }, info) => {
  test.skip(info.project.name !== 'desktop');
  for (const path of ['/admin', '/admin/']) {
    const res = await request.get(path, { maxRedirects: 0 });
    expect(res.status(), path).toBe(301);
    expect(res.headers()['location'], path).toBe('/admin/cms/');
    expect(res.headers()['x-robots-tag'], path).toContain('noindex');
  }
});

test('a result is added from an empty form; one the site could not show is refused with what to change (D-060)', async ({ page }, info) => {
  test.setTimeout(60_000);
  const editor = await openEditor(page);
  await editor.open('collections/results/new');
  await editor.fill('student', 'Phạm Đức Thử');
  await editor.choose('exam', 'HSG Toán');
  await editor.choose('prize', 'Giải Nhì');
  await editor.fill('date', '2026');
  await editor.choose('consent', 'Rồi, gia đình đã đồng ý');
  await editor.save();
  expect(await editor.refusal()).toMatch(/^Chưa lưu\..*tháng/s);
  expect(editor.commits).toEqual([]);

  await editor.fill('date', '12/2026');
  await editor.save();
  await expect.poll(() => editor.commits.length).toBe(1);
  const [{ message, saved }] = editor.commits;
  expect(message).toBe('Thêm thành tích: hsg-toan-pham-duc-thu');
  expect(Object.keys(saved)).toEqual(['src/content/results/hsg-toan-pham-duc-thu.yaml']);
  expect(parse(Object.values(saved)[0])).toEqual({ student: 'Phạm Đức Thử', exam: 'HSG Toán', prize: 'Giải Nhì', date: '12/2026', featured: false, consent: true });

  // The sign at the top says when the website has the change. A phone has it on the first screen, as a picture.
  if (info.project.name === 'mobile') await page.getByRole('button', { name: 'Quay lại danh sách chuyên mục' }).click();
  await expect(page.getByRole('button', { name: 'Website đang cập nhật…' })).toBeVisible({ timeout: 15_000 });
  editor.website.state = 'SUCCESS';
  await expect(page.getByRole('button', { name: 'Website đã cập nhật' })).toBeVisible({ timeout: 15_000 });
  expect(editor.broken).toEqual([]);
});

test('a text is changed in both languages side by side; the rest of the page stays as it was (D-060)', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  test.setTimeout(60_000);
  const editor = await openEditor(page);
  await editor.open('collections/pages/entries/maths');
  await editor.fill('h1', 'Lớp Toán tốt nhất Vinh');
  await editor.fill('h1', 'Maths at Linglot', 1);
  await editor.save();
  expect(await editor.refusal()).toContain('“tốt nhất”');
  expect(editor.commits).toEqual([]);

  await editor.fill('h1', 'Toán ở Linglot');
  await editor.save();
  await expect.poll(() => editor.commits.length).toBe(1);
  const path = 'src/content/pages/maths.yaml';
  const before = parse(readFileSync(path, 'utf8'));
  before.vi.h1 = 'Toán ở Linglot';
  before.en.h1 = 'Maths at Linglot';
  expect(parse(editor.commits[0].saved[path])).toEqual(before);
});

test.describe('for someone who reads English', () => {
  test.use({ locale: 'en-US' });
  test('the whole editor is in English and saves the same files; Settings changes the language (D-060)', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    test.setTimeout(60_000);
    const editor = await openEditor(page);
    await editor.open('collections/results/new');
    await editor.fill('student', 'Phạm Đức Thử');
    await editor.choose('exam', 'Thi chuyên (specialised school entrance)');
    await editor.fill('name', 'Đỗ trường chuyên tốt nhất');
    await editor.fill('nameEn', 'Admitted to a specialised Maths class');
    await editor.fill('date', '6/2026');
    await editor.choose('consent', 'Yes, the family has agreed');
    await editor.save();
    expect(await editor.refusal()).toMatch(/^Not saved\..*“tốt nhất”/s);

    await editor.fill('name', 'Đỗ lớp 10 chuyên Toán');
    await editor.save();
    await expect.poll(() => editor.commits.length).toBe(1);
    const [{ message, saved }] = editor.commits;
    expect(message).toBe('Add result: thi-chuyen-pham-duc-thu');
    expect(parse(saved['src/content/results/thi-chuyen-pham-duc-thu.yaml'])).toEqual({ student: 'Phạm Đức Thử', exam: 'Thi chuyên', name: 'Đỗ lớp 10 chuyên Toán', nameEn: 'Admitted to a specialised Maths class', date: '6/2026', featured: false, consent: true });
    await expect(page.getByRole('treeitem', { name: 'Notable results' })).toBeVisible();

    await editor.open('settings/language');
    await page.getByRole('combobox').first().click();
    await page.getByRole('option', { name: /Tiếng Việt/ }).click();
    await page.waitForFunction(() => !document.querySelector('link[rel="cms-config-url"]'));
    await editor.open('collections/results');
    await expect(page.getByRole('treeitem', { name: 'Thành tích nổi bật' })).toBeVisible({ timeout: 20_000 });
    expect(editor.broken).toEqual([]);
  });
});

/** editor.css hides these by Sveltia's own markup, so an upgrade of the CMS can bring them back. */
for (const [locale, menu, computer, phone, settings, panels, account, own] of [
  ['vi-VN', 'Tùy chọn trình chỉnh sửa', ['Xóa', 'Hoàn tác tất cả thay đổi', 'Hiển thị ngăn thứ hai'], ['Xem trên trang web', 'Kiểm tra lỗi', 'Lịch sử', 'Xóa', 'Hoàn tác tất cả thay đổi'], 'Cài đặt', ['Giao diện', 'Ngôn ngữ'], 'Tài khoản', ['Trang web', 'Cài đặt', 'Đăng xuất']],
  ['en-US', 'Editor Options', ['Delete', 'Revert All Changes', 'Show Second Pane'], ['View on Live Site', 'Validation', 'History', 'Delete', 'Revert All Changes'], 'Settings', ['Appearance', 'Language'], 'Account', ['Live Site', 'Settings', 'Sign Out']],
] as const) {
  test.describe(locale, () => {
    test.use({ locale });
    test('the editor shows only what a person editing the site needs (D-060)', async ({ page }, info) => {
      test.skip(info.project.name !== 'mobile' && info.project.name !== 'desktop');
      const editor = await openEditor(page);
      await editor.open('collections/teachers/entries/lam-nhi');
      await editor.field('role');
      // No machine translation, and one menu: that of the entry. The list behind the form has its own; it is inert.
      const labels = await page.locator('button:not([inert] *)').evaluateAll((all) => all.filter((b) => b.checkVisibility()).map((b) => b.ariaLabel ?? ''));
      expect(labels.filter((l) => /^(Dịch từ|Translate from)/.test(l))).toEqual([]);
      const menus = page.locator('button[aria-haspopup=menu]:visible:not([inert] *)');
      await expect(menus).toHaveCount(1);
      await menus.click();
      const shown = async (name: string) => {
        const open = page.getByRole('menu', { name });
        await expect(open).toBeVisible();
        return open.locator('.menuitem').evaluateAll((all) => all.filter((x) => x.checkVisibility()).map((x) => x.querySelector<HTMLElement>('.label')!.innerText.split('\n')[0]));
      };
      expect(await shown(menu)).toEqual(info.project.name === 'mobile' ? phone : computer);
      await editor.open('settings');
      expect(await shown(settings)).toEqual(panels);

      // A list is in the order of the website: "Sắp xếp" would change only what this person sees, not the site.
      for (const list of ['faq', 'results']) {
        await editor.open(`collections/${list}`);
        await expect(page.locator('main').getByRole('row').first()).toBeVisible({ timeout: 15_000 });
        await expect(page.locator('main button[aria-haspopup=menu]:visible'), list).toHaveCount(0);
      }

      // On a computer Sveltia offers to sign a phone in with a QR code. The code holds the access to GitHub itself.
      await expect(page.locator('.infobar')).toBeHidden();
      if (info.project.name === 'mobile') return;
      await page.getByRole('button', { name: /tài khoản|account/i }).click();
      expect((await shown(account)).slice(1)).toEqual(own); // After the name of the person.
    });
  });
}

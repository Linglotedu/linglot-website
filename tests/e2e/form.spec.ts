import { expect, test } from '@playwright/test';

test('with JavaScript on, a wrong phone shows an inline Vietnamese error and nothing is sent', async ({ page }) => {
  await page.goto('/lien-he');
  const form = page.locator('form[data-lead-form]').first();
  const phone = form.locator('input[name=phone]');
  await phone.fill('12345');
  await form.locator('input[name=parent_name]').fill('Nguyễn Thị Lan');
  // A plain check() waits for the row to stop moving; a forced one can miss it while the web fonts swap in.
  await form.locator('input[name=grade][value="9"]').check();
  await form.locator('input[name=consent_contact]').check();
  let posted = false;
  page.on('request', (r) => {
    if (r.url().endsWith('/api/lead')) posted = true;
  });
  await form.locator('button[type=submit]').click();
  const err = form.locator('.err');
  await expect(err).toBeVisible();
  await expect(err).toContainText('Số điện thoại chưa đúng');
  await expect(phone).toHaveAttribute('aria-invalid', 'true');
  await expect(phone).toBeFocused();
  await expect(form.locator('input[name=parent_name]')).toHaveValue('Nguyễn Thị Lan');
  await expect(page).toHaveURL(/\/lien-he/);
  expect(posted).toBe(false);

  // Fixing the number clears the error and the form goes through.
  await phone.fill('0961.704.435');
  await expect(err).toBeHidden();
  await form.locator('button[type=submit]').click();
  await expect(page).toHaveURL(/\/cam-on$/);
});

test('with JavaScript on, the form sends the render time and UTM tags', async ({ page }) => {
  await page.goto('/lien-he?utm_source=facebook&utm_campaign=hsg2026');
  const form = page.locator('form[data-lead-form]').first();
  await expect(form.locator('input[name=utm_source]')).toHaveValue('facebook');
  await expect(form.locator('input[name=utm_campaign]')).toHaveValue('hsg2026');
  const ts = Number(await form.locator('input[name=ts]').inputValue());
  expect(Math.abs(Date.now() - ts)).toBeLessThan(60_000);
});

test('the form works from the keyboard alone', async ({ page }) => {
  await page.goto('/lien-he#dang-ky');
  const form = page.locator('form[data-lead-form]').first();
  await form.locator('input[name=phone]').focus();
  await page.keyboard.type('0961 704 435');
  await page.keyboard.press('Tab');
  await page.keyboard.type('Nguyễn Thị Lan');
  await page.keyboard.press('Tab');
  // Radio group: the arrow keys pick a grade.
  await page.keyboard.press('ArrowRight');
  await expect(form.locator('input[name=grade]:checked')).toHaveCount(1);
  await expect(form.locator('input[name=parent_name]')).toHaveValue('Nguyễn Thị Lan');
  await expect(form.locator('input[name=phone]')).toHaveValue('0961 704 435');
  // Tab on through the subjects, the note and the privacy links to the required consent box.
  const consent = form.locator('input[name=consent_contact]');
  for (let i = 0; i < 12 && !(await consent.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press('Tab');
  await expect(consent).toBeFocused();
  await page.keyboard.press('Space');
  await expect(consent).toBeChecked();
  const submit = form.locator('button[type=submit]');
  for (let i = 0; i < 6 && !(await submit.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press('Tab');
  await expect(submit).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/cam-on$/);
});

test('the phone and Zalo are printed next to every form', async ({ page }) => {
  await page.goto('/toan');
  const side = page.locator('.lead-side').first();
  await expect(side.locator('a[href^="https://zalo.me/"]')).toBeVisible();
  await expect(side.locator('a[href^="tel:+84"]')).toBeVisible();
  // /lien-he drops the aside: the contact cards right above the form carry both (critique item 19).
  await page.goto('/lien-he');
  await expect(page.locator('.lead-side')).toHaveCount(0);
  await expect(page.locator('.ways a[href^="https://zalo.me/"]')).toBeVisible();
  await expect(page.locator('.ways a[href^="tel:+84"]').first()).toBeVisible();
});

test('the thank-you page offers the contact card as a vCard built from the settings', async ({ page, request }) => {
  await page.goto('/cam-on');
  await expect(page.locator('main a[href="/linglot.vcf"]')).toBeVisible();
  const res = await request.get('/linglot.vcf');
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toMatch(/^text\/(x-)?vcard/);
  expect(await res.text()).toContain('TEL;TYPE=CELL,PREF:+84');
});

test('the footer shows the current year and the FAQ uses native details', async ({ page }) => {
  await page.goto('/hoi-dap');
  await expect(page.locator('footer')).toContainText(`© ${new Date().getFullYear()}`);
  expect(await page.locator('main details').count()).toBeGreaterThan(0);
  const first = page.locator('main details').first();
  await first.locator('summary').click();
  await expect(first).toHaveAttribute('open', '');
});

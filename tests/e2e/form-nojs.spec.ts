import { expect, test } from '@playwright/test';

test.use({ javaScriptEnabled: false });

test('a parent with JavaScript off sends the form and lands on the thank-you page', async ({ page }) => {
  await page.goto('/lien-he');
  const form = page.locator('form[data-lead-form]').first();
  await form.getByLabel('Số điện thoại / Zalo của phụ huynh').fill('0961 704 435');
  await form.getByLabel('Tên phụ huynh').fill('Nguyễn Thị Lan');
  await form.locator('label.chip', { hasText: /^\s*Lớp\s*9\s*$/ }).click();
  await form.locator('input[name=consent_contact]').check();
  await form.getByRole('button', { name: /Gửi đăng ký/ }).click();
  await expect(page).toHaveURL(/\/cam-on$/);
  await expect(page.locator('main a[href^="https://zalo.me/"]').first()).toBeVisible();
  await expect(page.locator('main a[href^="tel:+84"]').first()).toBeVisible();
});

test('the English form with JavaScript off lands on the English thank-you page', async ({ page }) => {
  await page.goto('/en/contact');
  const form = page.locator('form[data-lead-form]').first();
  await form.locator('input[name=phone]').fill('+84 869 026 403');
  await form.locator('input[name=parent_name]').fill('Tran Van Binh');
  await form.locator('input[name=grade][value="11"]').check({ force: true });
  await form.locator('input[name=consent_contact]').check();
  await form.locator('button[type=submit]').click();
  await expect(page).toHaveURL(/\/en\/thank-you$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('a wrong phone with JavaScript off comes back with a Vietnamese error and the name kept', async ({ page }) => {
  await page.goto('/lien-he');
  const form = page.locator('form[data-lead-form]').first();
  await form.locator('input[name=phone]').fill('12345');
  await form.locator('input[name=parent_name]').fill('Nguyễn Thị Lan');
  await form.locator('input[name=grade][value="8"]').check({ force: true });
  await form.locator('input[name=consent_contact]').check();
  await form.locator('button[type=submit]').click();
  await expect(page.getByRole('alert')).toContainText('Số điện thoại chưa đúng');
  await expect(page.locator('input[name=parent_name]')).toHaveValue('Nguyễn Thị Lan');
});

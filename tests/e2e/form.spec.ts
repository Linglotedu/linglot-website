import { expect, test } from '@playwright/test';

test('with JavaScript on, a wrong phone shows an inline Vietnamese error and nothing is sent', async ({ page }) => {
  await page.goto('/lien-he');
  const form = page.locator('form[data-lead-form]').first();
  const phone = form.locator('input[name=phone]');
  await phone.fill('12345');
  await form.locator('input[name=parent_name]').fill('Nguyễn Thị Lan');
  await form.locator('input[name=grade][value="9"]').check({ force: true });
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

import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { PAGES } from './pages';

for (const p of PAGES) {
  test(`${p.path}: no serious or critical accessibility problems`, async ({ page }) => {
    await page.goto(p.path);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    const bad = violations
      .filter((v) => v.impact === 'serious' || v.impact === 'critical')
      .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`);
    expect(bad).toEqual([]);
  });
}

test('the server-rendered error page has no serious or critical accessibility problems', async ({ page }) => {
  await page.goto('/lien-he');
  const form = page.locator('form[data-lead-form]').first();
  await form.evaluate((f: HTMLFormElement) => (f.noValidate = true));
  await form.locator('input[name=consent_contact]').check();
  await form.evaluate((f: HTMLFormElement) => HTMLFormElement.prototype.submit.call(f));
  await expect(page.getByRole('alert')).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
});

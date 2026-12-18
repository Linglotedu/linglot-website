import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { open, PAGES } from './pages';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

for (const p of PAGES) {
  test(`${p.path}: no serious or critical accessibility problems`, async ({ page }) => {
    await open(page, p.path);
    await expect(page.locator('html')).toHaveAttribute('lang', p.lang);
    const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    const bad = violations
      .filter((v) => v.impact === 'serious' || v.impact === 'critical')
      .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`);
    expect(bad).toEqual([]);
  });
}

test('the server-rendered error page has no serious or critical accessibility problems', async ({ page }) => {
  await open(page, '/lien-he');
  const form = page.locator('form[data-lead-form]').first();
  await form.evaluate((f: HTMLFormElement) => (f.noValidate = true));
  await form.locator('input[name=consent_contact]').check();
  await form.evaluate((f: HTMLFormElement) => HTMLFormElement.prototype.submit.call(f));
  await expect(page.getByRole('alert')).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
});

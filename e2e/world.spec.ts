import { expect, test } from '@playwright/test';

for (const [zone, name, sign, start] of [
  ['America/New_York', 'US Dollar', '$', '$2,200'], ['Asia/Kolkata', 'Indian Rupee', '₹', '₹17,000'],
  ['Europe/Paris', 'Euro', '€', '€2,000'], ['Africa/Dakar', 'West African CFA Franc', 'CFA', '200,000'],
] as const) {
  test.describe(zone, () => {
    test.use({ timezoneId: zone });
    test(`starts in ${name}`, async ({ page }) => {
      await page.goto('/');
      await expect(page.getByRole('radio', { name })).toBeChecked();
      await expect(page.locator('.boat > text')).toHaveText(sign);
      if (process.env.SHOTS) { await page.waitForTimeout(1500); await page.screenshot({ path: `${process.env.SHOTS}/${test.info().project.name}-w-${zone.split('/')[1]}.png` }); }
      await page.getByRole('button', { name: 'Watch an example' }).click();
      await expect(page.locator('.balance')).toContainText(start, { timeout: 25_000 });
    });
  });
}

test('one tap changes the currency everywhere', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('radio', { name: 'British Pound' }).check();
  await expect(page.locator('.boat > text')).toHaveText('£');
  await page.getByLabel('More currencies').selectOption('VND');
  await expect(page.locator('.boat > text')).toHaveText('₫');
  await page.getByRole('button', { name: 'Start my semester' }).click();
  await expect(page.getByLabel('Currency')).toHaveValue('VND');
  await expect(page.locator('.sea-coins b').first()).toHaveText('₫');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

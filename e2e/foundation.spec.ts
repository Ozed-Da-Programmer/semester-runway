import { expect, test } from '@playwright/test';

test('shows the example answer and updates it', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  page.on('pageerror', (e) => problems.push(e.message));

  await page.goto('/');
  await expect(page.getByRole('status')).toHaveText('The money runs out in about 32 of 100 semesters.');
  await page.getByLabel('When is the next allowance due?').selectOption('2');
  await expect(page.getByRole('status')).toHaveText('The money runs out in about 3 of 100 semesters.');

  const sideways = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(sideways).toBeLessThanOrEqual(0);
  expect(problems).toEqual([]);
});

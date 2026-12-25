import { expect, test } from '@playwright/test';

test('makes the sailor look like you, and remembers', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Make it you' }).click();
  const box = page.getByRole('dialog', { name: 'Make it you' });
  await box.getByRole('radio', { name: 'Skin tone 2' }).check();
  await box.getByRole('radio', { name: 'Hijab' }).check();
  await box.getByRole('radio', { name: 'Purple' }).first().check();
  await box.getByRole('radio', { name: 'White' }).check();
  if (process.env.SHOTS) { await page.waitForTimeout(500); await page.screenshot({ path: `${process.env.SHOTS}/${test.info().project.name}-s1-picker.png` }); }
  await box.getByRole('button', { name: 'Done' }).click();
  await expect(box).toBeHidden();
  await page.reload();
  expect(await page.locator('.boat').innerHTML()).toContain('#e3ac80');
  await page.getByRole('button', { name: 'Make it you' }).click();
  await expect(page.getByRole('radio', { name: 'Hijab' })).toBeChecked();
});

test('sound is off until asked for, and remembers', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  page.on('pageerror', (e) => problems.push(e.message));
  await page.goto('/');
  const sound = page.getByRole('button', { name: 'Sound' });
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  await sound.click();
  await page.getByRole('button', { name: 'Watch an example' }).click();
  await expect(page.locator('.week')).toHaveText('Week 4 of 16', { timeout: 25_000 });
  await page.reload();
  await expect(sound).toHaveAttribute('aria-pressed', 'true');
  expect(problems).toEqual([]);
});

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

test('still works where sound is not available', async ({ page }) => {
  await page.addInitScript(() => { delete (window as { AudioContext?: unknown }).AudioContext; });
  await page.goto('/');
  await page.getByRole('button', { name: 'Sound' }).click();
  await page.getByRole('button', { name: 'Start my semester' }).click();
  await expect(page.getByLabel('Money you have now')).toBeVisible();
});

test('coins land in the boat and leave nothing behind', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('radio', { name: 'Euro' }).check();
  await expect(page.locator('.boat .gift')).toHaveCount(1);
  await page.waitForTimeout(1500);
  // Every coin has come to rest below the top edge of the hull, which is drawn over it.
  const above = await page.evaluate(() => {
    const svg = document.querySelector<SVGSVGElement>('.scene .boat')!, m = svg.getScreenCTM()!.inverse();
    return [...svg.querySelectorAll<SVGGElement>('.fall')].filter((c) => new DOMPoint(0, 0).matrixTransform(c.getScreenCTM()!).matrixTransform(m).y < 131).length;
  });
  expect(above).toBe(0);
});

test('Back never leads to an empty screen after stopping a plan', async ({ page }) => {
  await page.goto('/');
  const press = (name: string | RegExp) => page.getByRole('button', { name }).click();
  await press('Watch an example');
  await press('Skip');
  await press('How do I stay afloat?');
  await press('Compare ways to pay fees');
  await press('See my plan');
  await press('Follow this plan every week');
  await press('Stop following this plan');
  await page.goBack();
  await expect(page.getByRole('button', { name: 'Start my semester' })).toBeVisible();
  for (let i = 0; i < 4; i++) await page.goBack();
  // The voyage is skipped, so this is the answer screen and not a replay.
  await expect(page.locator('#answer')).toContainText('31 of 100');
});

import { expect, test, type Page } from '@playwright/test';

test.use({ timezoneId: 'Africa/Lagos' });
const answer = (page: Page) => page.locator('#answer');
let problems: string[];

test.beforeEach(async ({ page }) => {
  problems = [];
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  page.on('pageerror', (e) => problems.push(e.message));
  await page.goto('/');
});
test.afterEach(async ({ page }) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  expect(problems).toEqual([]);
});
const play = (page: Page) => page.getByRole('button', { name: 'Play my semester' }).click();
const skip = async (page: Page) => { await play(page); await page.getByRole('button', { name: 'Skip' }).click(); };
const shot = (page: Page, name: string, fullPage = false) =>
  process.env.SHOTS ? page.screenshot({ path: `${process.env.SHOTS}/${test.info().project.name}-${name}.png`, fullPage }) : null;

test('plays a semester to the end, then gives the answer', async ({ page }) => {
  await page.waitForTimeout(600);
  await shot(page, '1-start');
  await play(page);
  await expect(page.locator('.dry .sem-week')).toHaveText('Week 4 of 16');
  await page.waitForTimeout(250);
  await shot(page, '2-play');
  await expect(page.locator('.dry .sem-end')).toHaveText('Your money ran out with 7 weeks to go.');
  await page.waitForTimeout(900);
  await shot(page, '3-out');
  await expect(answer(page)).toHaveText('Your money runs out in about 31 of 100 semesters.');
  await expect(page.locator('.scrub-says')).toHaveText('Week 16: 31 of 100 have run out');
  await shot(page, '4-results');
});

test('finds a plan, uses it, and undoes it', async ({ page }) => {
  await skip(page);
  await page.getByRole('button', { name: 'Find my best plan' }).click();
  await expect(page.getByText('We tested 189 plans')).toBeVisible();
  await page.getByRole('button', { name: /^Easiest/ }).click();
  await expect(page.getByText('It was 31 of 100 before your changes.')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Easiest/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.scrub-says')).toContainText('Week 16');
  await page.waitForTimeout(500);
  await shot(page, '5-plan', true);
  await page.getByRole('button', { name: 'Undo all changes' }).click();
  await expect(answer(page)).toContainText('31 of 100');
});

test('compares ways to pay fees', async ({ page }) => {
  await skip(page);
  const fees = page.getByRole('region', { name: /Ways to pay/ });
  await expect(fees).toContainText('Borrow is the safest this semester.');
  await fees.getByRole('button', { name: /^In 3 parts/ }).click();
  await expect(answer(page)).toContainText('12 of 100');
});

test('works in any currency, and never changes your own numbers', async ({ page }) => {
  await page.getByLabel('Currency').selectOption('USD');
  await expect(page.getByLabel('Money you have now')).toHaveValue('2,200');
  await page.getByLabel('Money you have now').fill('3000');
  await page.getByLabel('Money you have now').blur();
  await page.getByLabel('Currency').selectOption('JPY');
  await expect(page.getByLabel('Money you have now')).toHaveValue('3,000');
  await expect(page.locator('.dry .runway')).toContainText('¥3,000');
  await page.reload();
  await expect(page.getByLabel('Money you have now')).toHaveValue('3,000');
  await page.getByRole('button', { name: 'Delete my numbers' }).click();
  await expect(page.getByLabel('Money you have now')).toHaveValue('140,000');
});

test('adds a big cost and rejects odd week counts', async ({ page }) => {
  await page.getByRole('button', { name: 'Add another big cost' }).click();
  await page.getByLabel('What is it?').fill('Laptop repair');
  await page.getByLabel('How much?').fill('40,000');
  await page.getByLabel('When?').selectOption('2');
  await page.getByRole('button', { name: 'Add cost' }).click();
  await expect(page.getByText('₦40,000, week 2')).toBeVisible();
  await page.getByLabel('Weeks left').fill('0');
  await expect(page.getByText('Use 2 to 30 weeks.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Play my semester' })).toBeDisabled();
  await page.getByLabel('Weeks left').fill('2');
  await skip(page);
  await expect(page.getByText('School fees is due after your last week, so it is not counted.')).toBeVisible();
});

test('blank and huge numbers still give an answer', async ({ page }) => {
  const boxes = ['Money you have now', 'Weekly spending', 'Allowance every 4 weeks', 'School fees to pay'];
  for (const l of boxes) await page.getByLabel(l).fill('');
  await skip(page);
  await expect(answer(page)).toContainText('100 of 100');
  await page.getByRole('button', { name: /^Edit/ }).click();
  for (const l of boxes) await page.getByLabel(l).fill('999999999999999');
  await play(page);
  await page.waitForTimeout(2500);
  await shot(page, '6-huge');
  await page.getByRole('button', { name: 'Skip' }).click();
  await expect(answer(page)).toContainText('100');
});

test('reduced motion goes straight to the answer', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await play(page);
  await expect(answer(page)).toContainText('31 of 100');
  await expect(page.locator('.scrub-says')).toHaveText('Week 16: 31 of 100 have run out');
});

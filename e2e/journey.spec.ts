import { expect, test, type Page } from '@playwright/test';

test.use({ timezoneId: 'Africa/Lagos' });
const slow = { timeout: 25_000 };
const answer = (page: Page) => page.locator('#answer');
const press = (page: Page, name: string | RegExp) => page.getByRole('button', { name }).click();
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
/** Nothing may stick out sideways, on any screen. */
const fits = (page: Page) => page.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => !e.closest('.hidden') && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.className || e.tagName));
const shot = async (page: Page, name: string, wait = 900) => {
  expect(await fits(page)).toEqual([]);
  if (!process.env.SHOTS) return;
  await page.waitForTimeout(wait);
  await page.screenshot({ path: `${process.env.SHOTS}/${test.info().project.name}-${name}.png` });
};
const example = async (page: Page) => { await press(page, 'Watch an example'); await press(page, 'Skip'); };

test('asks one question at a time, then sails', async ({ page }) => {
  await shot(page, 'v1-welcome', 1800);
  await press(page, 'Start my semester');
  await page.getByLabel('Money you have now').fill('140000');
  await expect(page.getByLabel('Money you have now')).toHaveValue('140,000');
  await shot(page, 'v2-money', 1500);
  await press(page, 'Next');
  await expect(page.getByRole('button', { name: 'Next' })).toBeDisabled();
  await page.getByLabel('Weekly spending').fill('15000');
  await expect(page.getByText('covers about 9 weeks')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('slider')).toHaveValue('16');
  await shot(page, 'v3-weeks');
  await press(page, 'Next');
  await page.getByLabel(/^Allowance or pay/).fill('70000');
  await page.getByLabel('Often late').check();
  await shot(page, 'v4-allowance');
  await press(page, 'Next');
  await page.getByLabel('School fees to pay').fill('60000');
  await press(page, 'Next');
  await press(page, '+ Textbooks');
  await page.getByLabel('How much?').fill('18000');
  await press(page, 'Add it');
  await expect(page.getByText('₦18,000, this week')).toBeVisible();
  await shot(page, 'v5-extras');
  await press(page, 'Set sail');
  await expect(page.locator('.week')).toHaveText(/Week \d+ of 16/);
  await expect(answer(page)).toContainText('of 100', slow);
});

test('plays the example to the end and explains it', async ({ page }) => {
  await press(page, 'Watch an example');
  await expect(page.locator('.week')).toHaveText('Week 4 of 16', slow);
  await shot(page, 'v6-sailing', 60);
  await expect(page.locator('.verdict')).toHaveText('Out of money, with 7 weeks to go.', slow);
  await shot(page, 'v7-aground', 1100);
  await expect(answer(page)).toHaveText('Your money runs out in about 31 of 100 semesters.');
  await expect(page.locator('.scrub-says')).toHaveText('Week 16: 31 of 100 have run aground', slow);
  await shot(page, 'v8-answer', 500);
});

test('goes from the answer to a plan, step by step', async ({ page }) => {
  await example(page);
  await press(page, 'How do I stay afloat?');
  await expect(page.getByText('We tested 189 plans')).toBeVisible();
  await press(page, /^Easiest/);
  await expect(page.getByRole('button', { name: /^Easiest/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.cap')).toBeVisible();
  await shot(page, 'v9-plan');
  await press(page, 'Compare ways to pay fees');
  await expect(page.getByText('Borrow is the safest this semester.')).toBeVisible();
  await press(page, /^In 3 parts/);
  await shot(page, 'v10-fees');
  await press(page, 'See my plan');
  await expect(answer(page)).toHaveText('Your plan moves you from 31 to 12 of 100');
  await shot(page, 'v11-final');
  await page.getByText('Adjust my plan').click();
  await press(page, 'Undo all changes');
  await expect(answer(page)).toHaveText('Now try your own plan');
});

test("the browser's Back button goes back one step", async ({ page }) => {
  await press(page, 'Start my semester');
  await page.getByLabel('Money you have now').fill('5000');
  await press(page, 'Next');
  await page.goBack();
  await expect(page.getByLabel('Money you have now')).toHaveValue('5,000');
  await page.goBack();
  await expect(page.getByRole('button', { name: 'Start over' })).toBeHidden();
  await expect(page.getByRole('button', { name: 'Start my semester' })).toBeVisible();
});

test('any currency, numbers remembered, and start over clears them', async ({ page }) => {
  await press(page, 'Start my semester');
  await page.getByLabel('Money you have now').fill('3000');
  await page.getByLabel('Currency').selectOption('JPY');
  await expect(page.getByLabel('Money you have now')).toHaveValue('3,000');
  await expect(page.locator('.box.big span')).toHaveText('¥');
  await press(page, 'Next');
  await page.getByLabel('Weekly spending').fill('400');
  await page.reload();
  // Carries on at the question we left, and can still jump back to the first.
  await press(page, 'Continue with my numbers');
  await expect(page.getByLabel('Weekly spending')).toHaveValue('400');
  await press(page, /^Step 1 of 6/);
  await expect(page.getByLabel('Money you have now')).toHaveValue('3,000');
  await press(page, 'Back');
  await press(page, 'Start over');
  await expect(page.getByLabel('Money you have now')).toHaveValue('');
});

test('nothing in, and huge numbers, still give an answer', async ({ page }) => {
  await press(page, 'Start my semester');
  await press(page, 'Next');
  await page.getByLabel('Weekly spending').fill('100');
  for (let i = 0; i < 4; i++) await press(page, 'Next');
  await press(page, 'Set sail');
  await press(page, 'Skip');
  await expect(answer(page)).toContainText('100 of 100');
  await press(page, 'Back');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Anything else big coming up?');
  await press(page, /^Step 1 of 6/);
  await page.getByLabel('Money you have now').fill('999999999999999');
  await expect(page.getByLabel('Money you have now')).toHaveValue('999,999,999,999');
  await shot(page, 'v12-huge');
  for (let i = 0; i < 5; i++) await press(page, 'Next');
  await press(page, 'Set sail');
  await expect(page.locator('.verdict')).toHaveText('You made it to the end!', slow);
  await shot(page, 'v13-made-it');
  // The voyage moves on by itself.
  await expect(answer(page)).toHaveText('Your money lasts in every semester we tried.', slow);
});

test('reduced motion goes straight to the answer', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await press(page, 'Watch an example');
  await expect(answer(page)).toContainText('31 of 100', slow);
  await expect(page.locator('.scrub-says')).toHaveText('Week 16: 31 of 100 have run aground', slow);
});

test('makes a picture to share, and saves it', async ({ page }) => {
  await example(page);
  await press(page, 'Share my result');
  const picture = page.getByRole('img', { name: 'My money could run out in 31 of 100 semesters' });
  await expect(picture).toBeVisible(slow);
  expect(await picture.evaluate((i: HTMLImageElement) => [i.naturalWidth, i.naturalHeight])).toEqual([1080, 1350]);
  await shot(page, 'v14-share');
  const save = async (name: string) => {
    const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: 'Save picture' }).click()]);
    expect(file.suggestedFilename()).toBe('my-semester.png');
    if (process.env.SHOTS) await file.saveAs(`${process.env.SHOTS}/${test.info().project.name}-${name}.png`);
  };
  await save('pic-risk');
  await press(page, 'Close');
  await press(page, 'How do I stay afloat?');
  await press(page, /^Without working/);
  await press(page, 'Compare ways to pay fees');
  await press(page, 'See my plan');
  await page.getByText('Adjust my plan').click();
  await page.getByRole('switch').check();
  await press(page, 'Share my result');
  await expect(page.getByRole('img', { name: /^My plan cuts my risk/ })).toBeVisible(slow);
  await save('pic-plan');
});

test('says so if the numbers take a while, and never shows an empty screen', async ({ page }) => {
  // Hold back the first answers from the background worker.
  await page.addInitScript(() => {
    const send = Worker.prototype.postMessage as (this: Worker, m: unknown) => void;
    (Worker.prototype as { postMessage: unknown }).postMessage = function (this: Worker, m: unknown) { setTimeout(() => send.call(this, m), 2000); };
  });
  await page.goto('/');
  await press(page, 'Watch an example');
  await expect(page.getByText('Getting your boat ready…')).toBeVisible();
  await expect(page.locator('.week')).toBeVisible(slow);
  await expect(page.getByText('Getting your boat ready…')).toBeHidden();
});

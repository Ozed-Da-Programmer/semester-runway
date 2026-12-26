import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

test.use({ timezoneId: 'Africa/Lagos' });
const slow = { timeout: 30_000 };
const press = (page: Page, name: string | RegExp) => page.getByRole('button', { name }).click();
const shot = async (page: Page, name: string) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  if (!process.env.SHOTS) return;
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${process.env.SHOTS}/${test.info().project.name}-${name}.png` });
};
const toFinal = async (page: Page) => {
  await page.goto('/');
  await press(page, 'Watch an example');
  await press(page, 'Skip');
  await press(page, 'How do I stay afloat?');
  await press(page, /^Easiest/);
  await press(page, 'Compare ways to pay fees');
  await press(page, 'See my plan');
};

test('sails the same semester again, and this time makes it', async ({ page }) => {
  await toFinal(page);
  await shot(page, 'f1-final');
  await press(page, 'Sail again with my plan');
  await expect(page.locator('.which')).toHaveText('The same hard semester, now with your plan.');
  await expect(page.locator('.verdict')).toHaveText('You made it to the end!', slow);
  await shot(page, 'f2-again');
  // Back at the plan, with the choices still there.
  await expect(page.locator('#answer')).toHaveText('Your plan moves you from 31 to 5 of 100', slow);
});

test('follows a plan with a weekly check-in', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-01-04T09:00:00+01:00') });
  await toFinal(page);
  await press(page, 'Follow this plan every week');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Keep to ₦15,000 a week');
  await expect(page.getByText('Work 2 hours a week')).toBeVisible();
  await shot(page, 'f3-follow');
  const [file] = await Promise.all([page.waitForEvent('download'), press(page, 'Remind me every week')]);
  expect(file.suggestedFilename()).toBe('semester-check-in.ics');
  const text = readFileSync(await file.path(), 'utf8');
  expect(text).toContain('RRULE:FREQ=WEEKLY;COUNT=16');
  expect(text).not.toContain('15,000');

  // Three weeks later, with less money than planned.
  await page.clock.setSystemTime(new Date('2027-01-25T09:00:00+01:00'));
  await page.reload();
  await press(page, 'Open my plan');
  await expect(page.getByRole('slider')).toHaveValue('3');
  await page.getByLabel('Money you have now').fill('55000');
  await shot(page, 'f4-ask');
  await page.evaluate(() => {
    const seen: string[] = ((window as unknown as { seen: string[] }).seen = []);
    new MutationObserver(() => seen.push(document.querySelector('h1')?.textContent ?? '')).observe(document.body, { subtree: true, childList: true, characterData: true });
  });
  await press(page, 'Check in');
  await expect(page.getByText('less than this plan usually has by now')).toBeVisible();
  await expect(page.getByText('Your plan was ₦15,000.')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Keep to ₦12,000 a week');
  // The old number never flashes up first.
  expect(await page.evaluate(() => (window as unknown as { seen: string[] }).seen)).not.toContain('Keep to ₦15,000 a week');
  await shot(page, 'f5-behind');

  await press(page, 'Check in again');
  await page.getByLabel('Money you have now').fill('0');
  await press(page, 'Check in');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^You need about ₦[\d,]+ more$/);
  await shot(page, 'f6-need');

  await press(page, 'Check in again');
  await page.getByLabel('Money you have now').fill('20000');
  await page.getByRole('slider').fill('16');
  await press(page, 'Check in');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('You made it to the end!');
  await press(page, 'Plan a new semester');
  await expect(page.getByRole('button', { name: 'Open my plan' })).toBeHidden();
});

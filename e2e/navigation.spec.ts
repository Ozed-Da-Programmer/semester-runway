import { expect, test, type Page } from '@playwright/test';

test.use({ timezoneId: 'Africa/Lagos' });
const slow = { timeout: 25_000 };
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name });
const press = (page: Page, name: string | RegExp) => button(page, name).click();
const title = (page: Page) => page.getByRole('heading', { level: 1 });

const answerAll = async (page: Page) => {
  await page.goto('/');
  await press(page, 'Start my semester');
  await page.getByLabel('Money you have now').fill('90000');
  await press(page, 'Next');
  await page.getByLabel('Weekly spending').fill('9000');
  await press(page, 'Next');
};

test('Home works from every screen and nothing is lost', async ({ page }) => {
  await answerAll(page);
  await press(page, 'Home');
  await press(page, 'Continue with my numbers');
  await expect(title(page)).toHaveText('How many weeks are left?');
  await press(page, 'Next');
  await press(page, 'Next');
  await page.getByLabel('School fees to pay').fill('20000');
  await press(page, 'Next');
  await press(page, 'Set sail');

  // Leave in the middle of the voyage, then go straight to the results.
  await expect(page.locator('.week')).toHaveText(/^Week \d/, slow);
  await press(page, 'Home');
  await page.waitForTimeout(3000);
  await expect(title(page)).toHaveText('Will your money last the semester?');
  await press(page, 'See my results');
  await expect(title(page)).toContainText('of 100', slow);

  // Jump about in the results.
  await press(page, 'Step 4 of 4: Your plan');
  await expect(title(page)).toHaveText('Now try your own plan');
  await press(page, 'Step 2 of 4: Best plan');
  await expect(button(page, 'Step 2 of 4: Best plan')).toHaveAttribute('aria-current', 'step');
  await press(page, 'Home');

  // Still there tomorrow.
  await page.reload();
  await press(page, 'See my results');
  await expect(title(page)).toContainText('of 100', slow);
  await press(page, 'Home');
  await press(page, 'Edit my numbers');
  await expect(page.getByLabel('Money you have now')).toHaveValue('90,000');
  await press(page, 'Step 5 of 6: School fees');
  await expect(page.getByLabel('School fees to pay')).toHaveValue('20,000');
});

test('steps not reached yet cannot be opened', async ({ page }) => {
  await page.goto('/');
  await press(page, 'Start my semester');
  await expect(button(page, 'Step 2 of 6: Spending')).toBeEnabled();
  await expect(button(page, 'Step 3 of 6: Weeks left')).toBeDisabled();
});

test('Home from the example goes back to a fresh start', async ({ page }) => {
  await page.goto('/');
  await press(page, 'Watch an example');
  await press(page, 'Skip');
  await press(page, 'Back');
  await expect(button(page, 'Start my semester')).toBeVisible();
  await press(page, 'Watch an example');
  await press(page, 'Skip');
  await press(page, 'Play again');
  await expect(page.locator('.week')).toBeVisible();
  await press(page, 'Home');
  await press(page, 'Start my semester');
  await expect(page.getByLabel('Money you have now')).toHaveValue('');
});

test('Home from a followed plan', async ({ page }) => {
  await page.goto('/');
  await press(page, 'Watch an example');
  await press(page, 'Skip');
  await press(page, 'Step 4 of 4: Your plan');
  await press(page, 'Follow this plan every week');
  await press(page, 'Home');
  await press(page, 'Open my plan');
  await expect(title(page)).toContainText(/Keep to|You need/, slow);
});

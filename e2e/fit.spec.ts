import { expect, test, type Page } from '@playwright/test';

test.use({ timezoneId: 'Africa/Lagos' });

/** Real laptop windows are short once the browser's own bars are taken off. Nothing should need scrolling. */
for (const [width, height] of [[1174, 585], [1366, 641], [1536, 730]] as const) {
  test(`every card fits a ${width} by ${height} window`, async ({ page }) => {
    test.skip(test.info().project.name !== 'laptop', 'laptop sizes only');
    await page.setViewportSize({ width, height });
    const press = (name: string | RegExp) => page.getByRole('button', { name }).click();
    const fits = async (what: string, p: Page = page) => {
      await p.waitForTimeout(500);
      const over = await p.evaluate(() => {
        const box = document.querySelector('dialog[open]') ?? document.documentElement;
        return box.scrollHeight - box.clientHeight;
      });
      expect(over, what).toBeLessThanOrEqual(0);
      if (process.env.SHOTS && what.startsWith('pop')) await p.screenshot({ path: `${process.env.SHOTS}/${what}-${width}.png` });
    };
    await page.goto('/');
    await fits('first screen');
    await press('Make it you');
    await fits('pop-up sailor');
    await press('Done');
    await press('Start my semester');
    await page.getByLabel('Money you have now').fill('140000');
    await fits('money');
    await press('Next');
    await page.getByLabel('Weekly spending').fill('15000');
    await press('Next');
    await fits('weeks');
    await press('Next');
    await page.getByLabel(/^Allowance or pay/).fill('70000');
    await fits('allowance');
    await press('Next');
    await page.getByLabel('School fees to pay').fill('60000');
    await fits('fees due');
    await press('Next');
    await press('+ Textbooks');
    await fits('adding a cost');
    await page.getByLabel('How much?').fill('18000');
    await press('Add it');
    await fits('big costs');
    await press('Set sail');
    await press('Skip');
    await fits('answer');
    await press('Share my result');
    await expect(page.locator('.share img')).toBeVisible({ timeout: 25_000 });
    await fits('pop-up share');
    await press('Close');
    await press('How do I stay afloat?');
    await press(/^Easiest/);
    await fits('plan');
    await press('Compare ways to pay fees');
    await press(/^In 3 parts/);
    await fits('paying fees');
    await page.getByText('Change interest').click();
    await fits('paying fees, settings open');
    await press('See my plan');
    await fits('your plan');
    await page.getByText('Adjust my plan').click();
    await fits('your plan, settings open');
    await press('Follow this plan every week');
    await fits('following');
  });
}

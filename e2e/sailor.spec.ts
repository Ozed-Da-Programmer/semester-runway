import { expect, test } from '@playwright/test';

// The example's answer depends on the currency, so pin the place.
test.use({ timezoneId: 'Africa/Lagos' });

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

test('music starts quietly after the first tap, and can be turned down or muted', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  page.on('pageerror', (e) => problems.push(e.message));
  // Listen to what really reaches the speakers.
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect as (this: AudioNode, to: AudioNode) => AudioNode;
    (AudioNode.prototype as { connect: unknown }).connect = function (this: AudioNode, to: AudioNode) {
      if (to instanceof AudioDestinationNode && this.context instanceof AudioContext) {
        const ear = this.context.createAnalyser();
        connect.call(this, ear);
        (window as unknown as { ear: AnalyserNode }).ear = ear;
      }
      return connect.call(this, to);
    };
  });
  /** The loudest moment over half a second. */
  const loudness = () => page.evaluate(async () => {
    const ear = (window as unknown as { ear?: AnalyserNode }).ear;
    if (!ear || ear.context.state !== 'running') return 0;
    const d = new Float32Array(ear.fftSize);
    let top = 0;
    for (let i = 0; i < 25; i++) { ear.getFloatTimeDomainData(d); for (const x of d) top = Math.max(top, Math.abs(x)); await new Promise((r) => setTimeout(r, 20)); }
    return top;
  });
  await page.goto('/');
  expect(await loudness()).toBe(0);
  await page.getByRole('radio', { name: 'Euro' }).check();
  await expect.poll(loudness, { timeout: 25_000 }).toBeGreaterThan(0.005);
  expect(await loudness()).toBeLessThan(0.2);

  await page.getByRole('button', { name: 'Sound' }).click();
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${test.info().project.name}-s2-sound.png` });
  await page.getByRole('slider', { name: 'Volume' }).fill('10');
  await expect.poll(loudness).toBeLessThan(0.02);
  await page.getByRole('button', { name: 'Mute' }).click();
  await expect.poll(loudness).toBe(0);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('slider', { name: 'Volume' })).toBeHidden();

  await page.reload();
  await page.getByRole('button', { name: 'Watch an example' }).click();
  await page.waitForTimeout(1500);
  expect(await loudness()).toBe(0);
  const box = page.getByRole('button', { name: 'Sound, off' });
  await box.click();
  expect(await page.locator('.sound-panel').evaluate((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; })).toBe(true);
  await page.getByRole('button', { name: 'Turn on' }).click();
  await expect(page.locator('.sound-panel output')).toHaveText('10%');
  expect(problems).toEqual([]);
});

test('still works where sound is not available', async ({ page }) => {
  await page.addInitScript(() => { delete (window as { AudioContext?: unknown }).AudioContext; });
  await page.goto('/');
  await page.getByRole('button', { name: 'Sound' }).click();
  await page.getByRole('button', { name: 'Mute' }).click();
  await page.getByRole('button', { name: 'Turn on' }).click();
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

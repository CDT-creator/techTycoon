import { openWith, savedAt } from './company';
import { button, expect, middleOf, step, test } from './play';

/** The price and the launch plan by touch, in a company that has come that far. */

test('buyers and a price are tried before they are chosen', async ({ page, finger }) => {
  await openWith(page, savedAt('price'));
  const students = page.getByRole('radio', { name: /^Students/ });
  const wanted = page.locator('[data-figure=wanted] b');
  const fair = page.locator('[data-figure=fair] b');
  await expect(fair).toHaveText('$240');

  // Resting shows what it would come to. Nothing is chosen.
  await finger.press(await middleOf(students));
  await expect(fair).toHaveText('$146');
  await finger.lift();
  await expect(fair).toHaveText('$240');
  await expect(students).not.toBeChecked();

  await button(page, 'Set a price for everyday buyers').tap();
  const dial = page.getByRole('slider', { name: 'Price in the shop' });
  await expect(dial).toHaveAttribute('aria-valuenow', '240');
  const before = await wanted.textContent();
  await finger.drag(await middleOf(dial), { x: 60 });
  const dearer = Number(await dial.getAttribute('aria-valuenow'));
  expect(dearer).toBeGreaterThan(250);
  await expect(wanted).not.toHaveText(before!);

  // A rival opens the comparison, and the way back leads to the same price.
  await button(page, /^Compare with Prelude/).tap();
  await expect(page.getByRole('heading', { name: 'On the shelf' })).toBeVisible();
  await button(page, 'Go back').tap();
  await expect(dial).toHaveAttribute('aria-valuenow', String(dearer));

  await button(page, /^Price in the shop/).tap();
  await page.getByRole('textbox', { name: 'Price in the shop' }).fill('230');
  await page.keyboard.press('Enter');
  await expect(dial).toHaveAttribute('aria-valuenow', '230');
  await button(page, 'Fair price again').tap();

  await button(page, 'Ask them first').tap();
  // The answer comes up under the finger that asked, so the game lets a quick second tap by.
  const said = page.getByRole('dialog', { name: 'What everyday buyers said' });
  await step(button(page, 'Ask them for $15,000'), said);
  await expect(async () => {
    await button(page, 'Good to know').tap({ timeout: 1000 });
    await expect(said).toBeHidden({ timeout: 1000 });
  }).toPass();
  await button(page, 'Go with $240').tap();
  await expect(page.locator('.garage')).toBeVisible();
});

test('an order is a bet that has to be held', async ({ page, finger }) => {
  await openWith(page, savedAt('plan'));
  const large = page.getByRole('radio', { name: /^Large/ });
  const loud = page.getByRole('heading', { name: 'How loudly?' });
  await expect(loud).toBeVisible();
  await large.tap();
  await expect(large).toBeChecked();
  await button(page, 'Go with the large one').tap();

  const dial = page.getByRole('slider', { name: 'Phones to order' });
  const likely = Number(await dial.getAttribute('aria-valuenow'));
  await finger.drag(await middleOf(dial), { x: -40 });
  const units = Number(await dial.getAttribute('aria-valuenow'));
  expect(units).toBeLessThan(likely);

  // The price is still open, and looking at it changes nothing here.
  await page.goBack();
  await expect(loud).toBeVisible();
  await button(page, /Change the price$/).tap();
  await button(page, 'Go with $240').tap();
  await button(page, 'Go with the large one').tap();
  await expect(dial).toHaveAttribute('aria-valuenow', String(units));

  const sign = button(page, /^Hold to order/);
  await finger.press(await middleOf(sign));
  await page.waitForTimeout(300);
  await finger.lift();
  await expect(sign).toBeEnabled();
  await finger.press(await middleOf(sign));
  await expect(page.locator('.garage')).toBeVisible();

  // The finger lifts over whatever has come up under it, and that must not take it for a tap.
  await page.evaluate(() =>
    document.addEventListener('click', () => document.body.setAttribute('data-clicked', '')),
  );
  await finger.lift();
  await page.waitForTimeout(400);
  await expect(page.locator('body')).not.toHaveAttribute('data-clicked');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  // The next tap counts again.
  await button(page, /^Job sheet/).tap();
  await expect(page.getByRole('dialog')).toBeVisible();
});

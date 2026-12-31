import type { Locator, Page } from '@playwright/test';
import { openWith, savedAt } from './company';
import { button, expect, middleOf, step, test } from './play';

/** What fingers do that nobody planned: they slip off, come in pairs, and press while something is typed. */
// The phone of the player, held sideways.
test.use({ viewport: { width: 947, height: 332 } });

/** The longest that anything has to be held here, with something to spare. */
const HELD = 1700;

const garage = (page: Page) => page.locator('.garage');
const sign = (page: Page) => button(page, /^(Hold to order|Order) /);
const ruler = (page: Page) => page.getByRole('slider', { name: 'Phones to order' });
const price = (page: Page) => page.getByRole('slider', { name: 'Price in the shop' });
const now = async (dial: Locator) => Number(await dial.getAttribute('aria-valuenow'));

/** To the page of the plan on which the order is signed. */
async function toTheOrder(page: Page) {
  await openWith(page, savedAt('plan'));
  await page.getByRole('radio', { name: /^Medium/ }).tap();
  await step(button(page, 'Go with the medium one'), ruler(page));
}

test('an order that is typed has to be seen on the button before it is held', async ({
  page,
  finger,
}) => {
  await toTheOrder(page);
  await button(page, /^Phones to order/).tap();
  await page.getByRole('textbox', { name: 'Phones to order' }).fill('3600');
  await finger.press(await middleOf(sign(page)));
  await page.waitForTimeout(HELD);
  await finger.lift();
  await expect(garage(page)).toBeHidden();
  await expect(sign(page)).toContainText('3,600');
  await expect(sign(page)).toBeEnabled();
});

test('an order that changes under the finger is not signed', async ({ page, finger }) => {
  await toTheOrder(page);
  const at = await middleOf(sign(page));
  const { x, y, width, height } = (await page.locator('.market-order-dial').boundingBox())!;
  const units = await now(ruler(page));
  await finger.press(at);
  await page.waitForTimeout(100);
  const less = { x: x + width * 0.2, y: y + height * 0.7 };
  await finger.pressBeside(at, less);
  await finger.liftBeside(less);
  await page.waitForTimeout(HELD);
  await finger.lift();
  expect(await now(ruler(page))).toBeLessThan(units);
  await expect(garage(page)).toBeHidden();
  await expect(sign(page)).toBeEnabled();
});

test('a finger that slides off the button orders nothing', async ({ page, finger }) => {
  await toTheOrder(page);
  const { x, y } = await middleOf(sign(page));
  await finger.press({ x, y });
  await page.waitForTimeout(140);
  await finger.moveTo({ x: x - 240, y: y - 120 });
  await page.waitForTimeout(HELD);
  await expect(garage(page)).toBeHidden();
  await finger.lift();
  await expect(sign(page)).toBeEnabled();
});

test('nothing is ordered behind the back of a phone that was turned', async ({ page, finger }) => {
  await toTheOrder(page);
  await finger.press(await middleOf(sign(page)));
  await page.waitForTimeout(100);
  await page.setViewportSize({ width: 332, height: 947 });
  await page.waitForTimeout(HELD);
  await finger.lift();
  await page.setViewportSize({ width: 947, height: 332 });
  await expect(sign(page)).toBeEnabled();
});

test('comparing a rival leaves the price as it was', async ({ page }) => {
  await openWith(page, savedAt('price'));
  await step(button(page, 'Set a price for everyday buyers'), price(page));
  const before = await now(price(page));
  await button(page, /^Compare with /)
    .first()
    .tap();
  await expect(page.getByRole('heading', { name: 'On the shelf' })).toBeVisible();
  await button(page, 'Go back').tap();
  expect(await now(price(page))).toBe(before);
  await expect(button(page, `Go with $${before}`)).toBeVisible();
});

test('two short touches do not skip the launch film', async ({ page, finger }) => {
  await openWith(page, savedAt('launch', { phones: 2 }));
  const film = page.locator('.reveal');
  await expect(button(page, 'Turn down the lights')).toBeEnabled();
  const first = { x: 300, y: 160 };
  await finger.press(first);
  await page.waitForTimeout(60);
  const second = { x: 620, y: 120 };
  await finger.pressBeside(first, second);
  await page.waitForTimeout(60);
  await finger.liftBeside(second);
  await finger.lift();
  await page.waitForTimeout(HELD);
  await expect(film).toBeVisible();
  // One finger that stays skips it, and the next tap is a tap again.
  await finger.press(first);
  await expect(film).toBeHidden();
  await finger.lift();
  const paper = page.locator('.papers-next');
  const said = await paper.textContent();
  await page.waitForTimeout(500);
  await paper.tap();
  await expect(paper).not.toHaveText(said!);
});

test('the tags of the test lab stay where they are while the phone turns', async ({
  page,
  finger,
}) => {
  await openWith(page, savedAt('lab'));
  const tags = page.locator('.pin:not([data-hidden])');
  await expect(async () => {
    if (!(await tags.count()))
      await page.locator('.stop-foot button').last().tap({ timeout: 1000 });
    await expect(page.getByRole('button', { name: 'Is that all?' })).toBeVisible({ timeout: 1000 });
  }).toPass();
  await page.waitForTimeout(3000);
  const places = () => tags.evaluateAll((all) => all.map((tag) => tag.style.transform));
  const lines = () => page.locator('.pins path').evaluateAll((all) => all.map((l) => l.outerHTML));
  const [before, drawn] = [await places(), await lines()];
  expect(before.length).toBeGreaterThan(0);
  const at = { x: 250, y: 290 };
  await finger.press(at);
  for (let i = 1; i <= 12; i++) {
    await finger.moveTo({ x: at.x + i * 24, y: at.y });
    await page.waitForTimeout(60);
    expect(await places()).toEqual(before);
  }
  await finger.lift();
  expect(await lines()).not.toEqual(drawn);
});

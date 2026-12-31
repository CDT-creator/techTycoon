import type { Page } from '@playwright/test';
import { button, expect, openDoors, step, test } from './play';

/**
 * Dev mode is only in the game that `npm run dev` serves: `PORT=5173 npm run test:e2e -- dev`. The other
 * tests play the build for the shops, and there this looks that nothing of it can be seen.
 */
const panel = (page: Page) => page.getByRole('dialog', { name: 'Dev mode' });
const devKey = (page: Page) => page.locator('.dev-key');

async function toSettings(page: Page) {
  await page.goto('/');
  await openDoors(page, { founder: 'Ada', name: 'Northwind' });
  await step(button(page, 'Settings'), page.getByRole('heading', { name: 'Settings' }));
}
/** Whether this game was made for the shops. The developing one hands its 3D view to the console. */
const forShops = (page: Page) => page.evaluate(() => !('studio' in window));

test('the shops get a game without dev mode', async ({ page }) => {
  await toSettings(page);
  test.skip(!(await forShops(page)), 'This is the game of the maker.');
  await expect(page.getByText(/dev mode/i)).toHaveCount(0);
});

for (const viewport of [
  { width: 947, height: 332 },
  { width: 740, height: 340 },
])
  test.describe(`dev mode at ${viewport.width} by ${viewport.height}`, () => {
    test.use({ viewport });

    test('works on a copy, jumps, and closes with Back', async ({ page }) => {
      await toSettings(page);
      test.skip(await forShops(page), 'There is no dev mode in the game for the shops.');
      await step(button(page, 'Dev mode'), panel(page));
      await expect(panel(page).getByRole('button', { name: 'A day', exact: true })).toHaveCount(0);
      await button(page, 'Try it on a copy').tap();
      await expect(devKey(page)).toBeVisible();
      await expect(page.getByText('Northwind (Dev)')).toBeVisible();

      await devKey(page).tap();
      for (const name of ['Time', 'Money, parts', 'Luck', 'Look inside']) {
        await panel(page).getByRole('button', { name, exact: true }).tap();
        const small = await panel(page).evaluate((el) =>
          [...el.querySelectorAll('button, input')]
            .map((control) => ({ control, box: control.getBoundingClientRect() }))
            .filter(({ box }) => box.width < 40 || box.height < 40)
            .map(({ control }) => control.outerHTML),
        );
        expect(small, `controls too small for a thumb on ${name}`).toEqual([]);
        const box = (await panel(page).boundingBox())!;
        expect(box.y).toBeGreaterThanOrEqual(0);
        expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
      }
      await page.goBack();
      await expect(panel(page)).toHaveCount(0);

      await devKey(page).tap();
      await panel(page).getByRole('button', { name: 'Time', exact: true }).tap();
      await panel(page).getByRole('button', { name: 'Factory', exact: true }).tap();
      await expect(panel(page)).toHaveCount(0);
      await expect(page.getByText('The first ones off the line')).toBeVisible();
      await expect(devKey(page)).toBeVisible();
    });

    test('can be pushed aside without opening', async ({ page, finger }) => {
      await toSettings(page);
      test.skip(await forShops(page), 'There is no dev mode in the game for the shops.');
      await step(button(page, 'Dev mode'), panel(page));
      await button(page, 'Try it on a copy').tap();
      await expect(devKey(page)).toBeVisible();
      const from = (await devKey(page).boundingBox())!;
      await finger.drag({ x: from.x + 26, y: 12 }, { x: 120 });
      await expect(panel(page)).toHaveCount(0);
      await expect
        .poll(async () => (await devKey(page).boundingBox())!.x)
        .toBeCloseTo(from.x + 120, -1);
    });
  });

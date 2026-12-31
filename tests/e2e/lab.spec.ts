import { stations } from '../../src/design/stations';
import { button, expect, figures, goTo, middleOf, panel, test, toTheLab } from './play';

/** The two ends of the catalogue, once as most people see the lab and once with every fine figure. */
const walks = [
  { year: 'first', depth: 'Full' },
  { year: 'last', depth: 'Expert' },
] as const;

/** The lab speaks of what is on sale. What is not comes as news, in its own year. */
const LATER =
  /\byet\b|not invented|\bto come\b(?! back)|\barrives? in\b|nobody expects more|nobody offers/i;

for (const { year, depth } of walks)
  test(`every bench and page of the ${year} year opens, and none speaks of a later one`, async ({
    page,
  }) => {
    await toTheLab(page, { year });
    for (const { name, short } of stations) {
      await goTo(page, short);
      const bench = page.getByRole('tabpanel', { name });
      await expect(bench.getByRole('heading', { name, level: 2 })).toBeVisible();
      await bench.getByRole('radio', { name: depth, exact: true }).tap();
      // Only the pages that have something to choose in this year. One alone needs no tab.
      const pages = bench.getByRole('tablist', { name: /^Pages of/ }).getByRole('tab');
      for (const one of await pages.all()) {
        await one.tap();
        await expect(one).toHaveAttribute('aria-selected', 'true');
        await expect(bench).not.toContainText(LATER);
      }
      await expect(bench).not.toContainText(LATER);
      await bench.getByRole('radio', { name: 'Simple', exact: true }).tap();
      const answers = bench.getByRole('radiogroup', { name: 'Ready-made answers' });
      await expect(answers.getByRole('radio').first()).toBeVisible();
    }
    await goTo(page, 'Sign off');
    await expect(page.getByRole('tabpanel', { name: 'Pre-flight sheet' })).toBeVisible();
  });

test('a page that is not there in 2007 hands what matters to its neighbour', async ({ page }) => {
  await toTheLab(page);
  await goTo(page, 'Features');
  await expect(panel(page).getByRole('tab')).toHaveText(['Sound', 'Keys', 'Extras']);
  await goTo(page, 'Features', 'Extras');
  await expect(panel(page)).toContainText('Code only');
  await expect(panel(page)).toContainText('No protection');
  await goTo(page, 'Cameras', 'Housing');
  await expect(panel(page).getByRole('radiogroup', { name: 'Place' })).toBeVisible();
});

test('a phone of the first year takes a full keyboard and a back that comes off', async ({
  page,
}) => {
  await toTheLab(page);
  await goTo(page, 'Features', 'Keys');
  const keyboard = panel(page).getByRole('radio', { name: /^Full keyboard/ });
  await keyboard.tap();
  await expect(keyboard).toHaveAttribute('aria-checked', 'true');
  await goTo(page, 'Battery', 'Battery');
  const lid = panel(page).getByRole('switch', { name: /^Back that comes off/ });
  await lid.tap();
  await expect(lid).toHaveAttribute('aria-checked', 'true');
});

test('the simple depth has a view of its own, and Full goes back to the one of its page', async ({
  page,
}) => {
  await toTheLab(page);
  await goTo(page, 'Looks', 'Screen');
  const view = (name: string) =>
    page.getByRole('group', { name: 'View' }).getByRole('button', { name });
  await expect(view('Front')).toHaveAttribute('aria-pressed', 'true');
  await panel(page).getByRole('radio', { name: 'Simple', exact: true }).tap();
  await expect(view('Back')).toHaveAttribute('aria-pressed', 'true');
  await panel(page).getByRole('radio', { name: 'Full', exact: true }).tap();
  await expect(view('Front')).toHaveAttribute('aria-pressed', 'true');
});

test('a dial follows the finger, and one undo brings it back', async ({ page, finger }) => {
  await toTheLab(page);
  await goTo(page, 'Battery', 'Battery');
  const dial = panel(page).getByRole('slider', { name: 'Battery' });
  const amount = () => dial.getAttribute('aria-valuenow');
  const before = await amount();
  const hours = await figures(page).getByRole('button', { name: /hours/ }).textContent();

  await finger.drag(await middleOf(dial), { x: 90 });
  await expect.poll(amount).not.toBe(before);
  expect(Number(await amount())).toBeGreaterThan(Number(before));
  await expect(figures(page).getByRole('button', { name: /hours/ })).not.toHaveText(hours!);

  await button(page, 'Undo').tap();
  await expect.poll(amount).toBe(before);
  await expect(button(page, 'Undo')).toBeDisabled();
  await button(page, 'Redo').tap();
  await expect.poll(amount).not.toBe(before);
});

test('a swipe that starts on a dial scrolls the page and changes nothing', async ({
  page,
  finger,
}) => {
  await toTheLab(page);
  await goTo(page, 'Battery', 'Battery');
  const dial = panel(page).getByRole('slider', { name: 'Battery' });
  const before = await dial.getAttribute('aria-valuenow');
  const from = await middleOf(dial);
  await finger.drag(from, { y: -80 });
  await expect.poll(async () => (await dial.boundingBox())!.y).toBeLessThan(from.y - 40);
  await expect(dial).toHaveAttribute('aria-valuenow', before!);
  await expect(button(page, 'Undo')).toBeDisabled();
});

test('resting on a tile shows what it would do, and a tap chooses it', async ({ page, finger }) => {
  await toTheLab(page);
  await goTo(page, 'Body', 'Back');
  const tiles = panel(page).getByRole('radiogroup', { name: /for the back$/ });
  const chosen = tiles.getByRole('radio', { checked: true });
  const other = tiles.getByRole('radio', { checked: false, disabled: false }).first();
  const used = (await chosen.textContent())!;
  const plain = (await figures(page).textContent())!;

  await finger.press(await middleOf(other));
  await expect(figures(page)).not.toHaveText(plain);
  await finger.lift();
  await expect(figures(page)).toHaveText(plain);
  await expect(chosen).toHaveText(used);
  await expect(button(page, 'Undo')).toBeDisabled();

  await other.tap();
  await expect(chosen).not.toHaveText(used);
  await expect(button(page, 'Undo')).toBeEnabled();
});

test('typing a size with the keyboard up leaves the lab where it was', async ({ page }) => {
  await toTheLab(page);
  const corner = () => button(page, 'Leave the lab').boundingBox();
  const before = await corner();
  await button(page, /^Height.*Type a number/).tap();
  // What an on-screen keyboard does to the window.
  const { width, height } = page.viewportSize()!;
  await page.setViewportSize({ width, height: height / 2 });
  const field = panel(page).getByRole('textbox', { name: 'Height' });
  await expect(field).toBeInViewport();
  await field.fill('115');
  await field.press('Enter');
  await page.setViewportSize({ width, height });
  await expect(panel(page).getByRole('slider', { name: 'Height' })).toHaveAttribute(
    'aria-valuenow',
    '115',
  );
  await expect.poll(corner).toEqual(before);
});

test('an ordinary phone never leaves the shelves of today', async ({ page }) => {
  await toTheLab(page);
  await button(page, /^More/).tap();
  await page.getByRole('button', { name: /^Ready-made/ }).tap();
  // On 1 January 2007 one of them could be built. The others wait for their parts.
  const ready = page.getByRole('group', { name: 'Ready-made phones' }).getByRole('button');
  await expect(ready).toHaveCount(1);
  await ready.tap();
  await button(page, /Change the name and year/).tap();
  const year = page.getByRole('slider', { name: 'Year' });
  await year.press('End');
  await expect(year).toHaveAttribute('aria-valuenow', '2007');
  await expect(year).toHaveAttribute('aria-valuemax', '2007');
});

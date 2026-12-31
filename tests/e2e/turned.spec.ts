import { openWith, savedAt } from './company';
import { button, expect, goTo, middleOf, panel, step, test, toTheLab } from './play';

// A phone held upright whose picture will not turn.
test.use({ viewport: { width: 390, height: 844 } });

test('an upright phone is asked to turn, or plays with everything drawn sideways', async ({
  page,
  finger,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Turn your phone sideways' })).toBeVisible();
  await button(page, 'My screen stays upright').tap();
  await toTheLab(page);
  await goTo(page, 'Battery', 'Battery');
  const dial = panel(page).getByRole('slider', { name: 'Battery' });
  const before = await dial.getAttribute('aria-valuenow');

  // To the right in the game is down on the glass, and down in the game is to the left.
  await finger.drag(await middleOf(dial), { y: 90 });
  await expect(dial).not.toHaveAttribute('aria-valuenow', before!);
  await button(page, 'Undo').tap();
  await expect(dial).toHaveAttribute('aria-valuenow', before!);

  const from = await middleOf(dial);
  await finger.drag(from, { x: 80 });
  await expect.poll(async () => (await dial.boundingBox())!.x).toBeGreaterThan(from.x + 40);
  await expect(dial).toHaveAttribute('aria-valuenow', before!);
});

test('for the phone in the hand nothing is drawn sideways, and afterwards everything is again', async ({
  page,
}) => {
  await openWith(page, [...savedAt('lab', { seed: 5 }), ['tech-tycoon/turned', 'yes']]);
  const frame = page.locator('.app');
  const way = button(page, /try it yourself/i);
  await expect(async () => {
    if (!(await way.isVisible()))
      await page.locator('.stop-foot button').last().tap({ timeout: 1000 });
    await expect(way).toBeVisible({ timeout: 1000 });
  }).toPass();
  await step(way, button(page, 'Pick it up'));
  await expect(frame).toHaveAttribute('data-turned');
  const screen = page.getByRole('img', { name: 'The screen of Model One' });
  await step(button(page, 'Pick it up'), screen);
  await expect(frame).not.toHaveAttribute('data-turned');
  const { width, height } = (await screen.boundingBox())!;
  expect(height).toBeGreaterThan(width);
  await button(page, 'Back to the bench').tap();
  await expect(frame).toHaveAttribute('data-turned');
  await expect(page.getByRole('heading', { name: 'Turn your phone sideways' })).toBeHidden();
});

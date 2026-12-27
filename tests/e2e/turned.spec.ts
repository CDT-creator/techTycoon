import { button, expect, goTo, middleOf, panel, test, toTheLab } from './play';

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

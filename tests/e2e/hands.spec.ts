import type { Locator, Page } from '@playwright/test';
import { openWith, savedAt } from './company';
import { button, expect, type Finger, middleOf, step, test } from './play';

/** A phone in the player's own hands, on the rig, and what is written on its box. */
// The phone of the player who asked for this, held sideways.
test.use({ viewport: { width: 947, height: 332 } });

/** Whoever is drawn by lot is the same in every run. */
const LOT = { seed: 5 };

const screen = (page: Page) => page.getByRole('img', { name: 'The screen of Model One' });
/** A place on the glass, as shares of its width and height. */
async function placeOn(glass: Locator, across: number, down: number) {
  const box = (await glass.boundingBox())!;
  return { x: box.x + box.width * across, y: box.y + box.height * down };
}
/** Longer than the phone of 2007 needs to feel it. */
async function press(page: Page, finger: Finger, at: { x: number; y: number }) {
  await finger.press(at);
  await page.waitForTimeout(260);
  await finger.lift();
  await page.waitForTimeout(260);
}
/** What the held phone shows can only be read off its glass, so its colours are compared. */
const picture = (page: Page) =>
  screen(page).evaluate((c) => (c as HTMLCanvasElement).toDataURL('image/webp', 0.4));

/** Past what the lab has to say, to the table with the player's own tests. */
async function toTheBench(page: Page) {
  const bench = page.getByRole('heading', { name: 'Four tests of your own' });
  const way = button(page, /try it yourself/i);
  await expect(async () => {
    if (!(await way.isVisible()))
      await page.locator('.stop-foot button').last().tap({ timeout: 1000 });
    await expect(way).toBeVisible({ timeout: 1000 });
  }).toPass();
  await step(way, bench);
}

/** The rig is made for hands. Whoever would rather dial an amount asks for it. */
const dials = (page: Page) => button(page, 'Use the dials');
/** While something is being done to a phone. */
const breathless = (page: Page) => page.getByText('Nobody breathes.');

/** The player's phone as it is held for writing. */
const UPRIGHT = { width: 412, height: 780 };

test('the ribbon opens a phone of 2007, and its screen answers a finger', async ({
  page,
  finger,
}) => {
  await openWith(page, savedAt('lab', LOT));
  await toTheBench(page);
  await step(button(page, 'Pick it up'), screen(page));
  await expect(page.getByText('Turn your phone upright, and this one fills it')).toBeVisible();
  const small = (await screen(page).boundingBox())!;
  await page.setViewportSize(UPRIGHT);
  await expect(page.getByText(/^Turn your phone/)).toBeHidden();
  await expect
    .poll(async () => (await screen(page).boundingBox())!.width)
    .toBeGreaterThan(small.width * 1.8);
  await expect(button(page, /^22 pictures a second/)).toBeVisible();

  const locked = await picture(page);
  const ribbon = await placeOn(screen(page), 0.1, 0.2);
  const { height } = (await screen(page).boundingBox())!;
  // A short tug lets go again.
  await finger.drag(ribbon, { y: height * 0.12 });
  await page.waitForTimeout(900);
  const { x, y } = ribbon;
  await finger.press({ x, y });
  for (let i = 1; i <= 8; i++) {
    await page.waitForTimeout(40);
    await finger.drag({ x, y: y + ((i - 1) * height) / 16 }, { y: height / 16 }, 1);
  }
  await finger.drag({ x, y }, { y: height * 0.7 }, 14);
  await page.waitForTimeout(1200);
  // Four of anything will do for a code.
  for (let i = 0; i < 4; i++) await press(page, finger, await placeOn(screen(page), 0.5, 0.6));
  expect(await picture(page)).not.toBe(locked);

  // The papers of the phone are the last in the upper row, and its call key leads home from them.
  await press(page, finger, await placeOn(screen(page), 0.86, 0.66));
  await page.waitForTimeout(1500);
  const papers = await picture(page);
  await button(page, 'The key that leads home').tap();
  await page.waitForTimeout(400);
  expect(await picture(page)).not.toBe(papers);

  await button(page, /until it answers$/).tap();
  await expect(page.getByRole('dialog')).toContainText('186');
  await button(page, 'Close').tap();
  await button(page, 'Back to the bench').tap();
  // The bench is for a phone that lies.
  await expect(page.getByRole('heading', { name: 'Turn your phone sideways' })).toBeVisible();
  await page.setViewportSize({ width: 947, height: 332 });
  await expect(page.getByText('4 left')).toBeVisible();
});

test('what runs on the held phone goes on when the player turns their own', async ({
  page,
  finger,
}) => {
  await openWith(page, savedAt('lab', LOT));
  await toTheBench(page);
  await step(button(page, /^Play a game/), button(page, 'Play Buttonhole'));
  await step(button(page, 'Play Buttonhole'), screen(page));
  // A game lies down with the player's phone, so it is as wide as the glass at once.
  const lying = (await screen(page).boundingBox())!;
  expect(lying.width).toBeGreaterThan(lying.height * 1.3);
  await page.waitForTimeout(2500);
  await press(page, finger, await placeOn(screen(page), 0.5, 0.5));
  await expect(button(page, /after [1-9] min/)).toBeVisible();
  await page.setViewportSize(UPRIGHT);
  const taller = async () => {
    const { width, height } = (await screen(page).boundingBox())!;
    return height / width;
  };
  await expect.poll(taller).toBeGreaterThan(1.3);
  // Still warm from the same game, which nobody touches any more and which therefore ends by itself.
  await expect(button(page, /after [1-9] min/)).toBeVisible();
  const verdict = page.getByRole('dialog');
  await expect(verdict).toBeVisible({ timeout: 30_000 });
  await expect(verdict.getByRole('button', { name: 'Back to the bench' })).toBeInViewport();
});

test('a test of one’s own is spent, and says what it came to', async ({ page, finger }) => {
  await openWith(page, savedAt('lab', LOT));
  await toTheBench(page);
  await button(page, /^Measure it/).tap();
  await expect(page.getByText(/It uses one of your 4 tests/)).toBeVisible();
  await step(button(page, 'Open the tape measure'), screen(page));
  const verdict = page.getByRole('dialog');
  await expect(async () => {
    await press(page, finger, await placeOn(screen(page), 0.5, 0.5));
    await expect(verdict).toBeVisible({ timeout: 9000 });
  }).toPass();
  await expect(verdict).toContainText('Three more tests in this round');
  await verdict.getByRole('button', { name: 'Back to the bench' }).tap();
  await expect(page.getByText('3 left')).toBeVisible();
});

test('a prototype falls from too high, and its height may not stand on the box', async ({
  page,
}) => {
  await openWith(page, savedAt('lab', LOT));
  await toTheBench(page);
  await button(page, /^Let it fall/).tap();
  await step(button(page, 'Take it to the drop tower'), dials(page));
  await step(dials(page), button(page, 'Let go'));
  const height = page.getByRole('slider', { name: 'Height' });
  await height.press('End');
  await expect(page.getByText('Off a ladder')).toBeVisible();
  await step(button(page, 'Let go'), breathless(page));
  await expect(page.getByRole('heading', { name: 'That was too much' })).toBeVisible({
    timeout: 40_000,
  });
  await expect(page.getByText(/^On a corner it takes up to 1\.\d/)).toBeVisible();
  await expect(button(page, 'Another one, $4,000')).toBeVisible();
  await button(page, 'Back to the bench').last().tap();
  await expect(page.getByText('3 left')).toBeVisible();
});

test('a finger lifts a prototype and lets go of it, or puts it back for nothing', async ({
  page,
  finger,
}) => {
  await openWith(page, savedAt('lab', LOT));
  await toTheBench(page);
  await button(page, /^Let it fall/).tap();
  await step(button(page, 'Take it to the drop tower'), dials(page));
  const how = page.getByText('Lift it with a finger, and let go.');
  const from = await middleOf(page.locator('.rig-grip'));
  // A tap turns it onto its next side.
  await expect(page.getByRole('radio', { name: 'Corner' })).toBeChecked();
  await finger.press(from);
  await finger.lift();
  await expect(page.getByRole('radio', { name: 'Edge' })).toBeChecked();
  // Up, and down again onto the stone.
  await finger.press(from);
  await finger.moveTo({ x: from.x, y: from.y - 60 });
  await expect(page.locator('.rig-running')).toContainText('0.6');
  await finger.moveTo({ x: from.x, y: from.y - 4 });
  await expect(page.locator('.rig-running')).toContainText('0.0');
  await finger.lift();
  await expect(how).toBeVisible();
  // This time it falls.
  await finger.press(from);
  for (let i = 1; i <= 10; i++) await finger.moveTo({ x: from.x, y: from.y - 13 * i });
  await page.waitForTimeout(700);
  await finger.lift();
  await expect(page.getByRole('button', { name: 'Back to the bench' }).last()).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.locator('.lab-side')).toContainText(/1\.\d\u00a0m/);
  await button(page, 'Back to the bench').last().tap();
  await expect(page.getByText('3 left')).toBeVisible();
});

test('whoever walks away with a finger on it has still done it', async ({ page, finger }) => {
  await openWith(page, savedAt('lab', LOT));
  await toTheBench(page);
  await button(page, /^Bend it/).tap();
  await step(button(page, 'Lay it on the rails'), dials(page));
  const from = await middleOf(page.locator('.rig-grip'));
  await finger.press(from);
  await finger.moveTo({ x: from.x, y: from.y + 30 });
  await expect(page.locator('.rig-running')).toContainText('kg');
  await expect(page.locator('.rig-running')).not.toContainText(/^0/);
  await page.goBack();
  await expect(page.getByText('3 left')).toBeVisible();
  await finger.lift();
});

test('the rig keeps what was paid for, whoever walks away, and closes with the last test', async ({
  page,
}) => {
  await openWith(page, savedAt('lab', LOT));
  await toTheBench(page);
  const tower = button(page, 'Take it to the drop tower');
  await button(page, /^Let it fall/).tap();
  await step(tower, dials(page));
  await step(dials(page), button(page, 'Let go'));
  await step(button(page, 'Let go'), breathless(page));
  await page.goBack();
  await expect(page.getByText('3 left')).toBeVisible();
  // Another prototype may still be broken, and then every other test of the round is done.
  for (const [name, go, start] of [
    [/^Sink it/, 'Fill the tank', 'Sink it'],
    [/^Bend it/, 'Lay it on the rails', 'Press'],
    [/^Keys and plug/, 'Start the finger', 'Start it'],
  ] as const) {
    await page.locator('.trial', { hasText: name }).tap();
    await step(button(page, go), dials(page));
    await step(dials(page), button(page, start));
    await step(button(page, start), breathless(page));
    await page.goBack();
  }
  await expect(page.getByRole('heading', { name: 'No test is left in this round' })).toBeVisible();
  await expect(page.getByText(/^The rig is closed/)).toBeVisible();
  for (const card of await page.locator('.trial').all()) await expect(card).toBeDisabled();
  await step(button(page, 'Pick it up'), screen(page));
  await expect(page.getByText('Just to play')).toBeVisible();
});

test('a test whose phone is shelved in another tab ends in the hand', async ({ page, context }) => {
  await openWith(page, savedAt('lab', LOT));
  await toTheBench(page);
  const other = await context.newPage();
  await other.goto('/');
  await other.getByRole('button', { name: /^Job sheet/ }).tap();
  await other.getByRole('button', { name: 'Shelve the project' }).tap();
  await other.getByRole('button', { name: 'Yes, shelve it' }).tap();
  await expect(screen(page)).toBeVisible({ timeout: 20_000 });
  await other.close();
});

test('a line is written on the box, held against what was seen, and taken back', async ({
  page,
  finger,
}) => {
  await openWith(page, savedAt('plan', LOT));
  await step(
    button(page, /^What the box claims/),
    page.getByRole('heading', { name: 'What the box claims' }),
  );
  await button(page, /^A fall/).tap();
  const line = page.getByRole('article').first();
  await expect(line).toContainText('Somebody has seen it');
  const dial = line.getByRole('slider', { name: 'A fall' });
  await finger.drag(await middleOf(dial), { x: 70 });
  await expect(line).toContainText('More than anybody has seen');
  await button(page, 'Undo the last change').tap();
  await expect(line).toContainText('Somebody has seen it');
  await button(page, 'Print it').tap();
  await expect(button(page, /^What the box claims/)).toContainText('Survives a fall of');
});

test('somebody doubts the box, and one answer can be given', async ({ page }) => {
  await openWith(page, savedAt('claim', { ...LOT, claims: [{ kind: 'fall', value: 3 }] }));
  await expect(page.getByRole('heading', { name: 'What do you say?' })).toBeVisible();
  await expect(page.getByText('Survives a fall of 3.0\u00a0m')).toBeVisible();
  await page.getByRole('radio', { name: /^Say nothing/ }).tap();
  await button(page, 'Look the other way').tap();
  await expect(page.getByRole('heading', { name: 'It smoulders' })).toBeVisible();
  await step(button(page, 'Back to the garage'), page.locator('.garage'));
  await expect(page.getByText(/^Somebody doubts/)).toBeHidden();
});

import type { Locator, Page } from '@playwright/test';
import type { StopId } from '../../src/business';
import { answerOnce, untilStop } from '../../src/business/testing/play';
import { middle } from '../../src/business/testing/phones';
import type { Claim, Company } from '../../src/design/types';
import { FakeDrawer } from '../../src/state/fakes';
import { openGame } from '../../src/state/store';
import { button, expect, type Finger, middleOf, step, test } from './play';

/**
 * A phone in the player's own hands, on the rig, and what is written on its box. The company is played as far as
 * the test lab by the rules of the game, and lies in the browser's storage like any other save.
 */
// The phone of the player who asked for this, held sideways.
test.use({ viewport: { width: 947, height: 332 } });

const COMPANY: Company = { founder: 'Ada', name: 'Northwind', logo: 'orbit', colour: '#f2663c' };

function saved(at: StopId | 'claim', claims: Claim[] = []): [string, string][] {
  const drawer = new FakeDrawer();
  const { useGame } = openGame(drawer);
  const game = useGame.getState;
  game().found(COMPANY);
  game().openBusiness(2007);
  const { id: _id, createdAt: _made, updatedAt: _seen, ...phone } = middle(2007);
  const box = { ...phone.box, claims };
  const id = game().start({ ...phone, box, name: 'Model One', stage: 'draft' });
  game().lock(id);
  game().develop(id);
  // Whoever is drawn by lot is the same in every run.
  let play = {
    business: { ...game().business!, seed: 5 },
    designs: game().designs,
    happenings: [],
  };
  play = untilStop(play) as typeof play;
  while (play.business.project && play.business.project.waits !== at)
    play = untilStop(answerOnce(play)) as typeof play;
  while (at === 'claim' && play.business.showing[0]?.kind !== 'claim')
    play = untilStop({
      ...play,
      business: { ...play.business, showing: play.business.showing.slice(1) },
    }) as typeof play;
  useGame.setState({
    business: play.business,
    designs: play.designs,
    stack: [{ name: 'home' }],
  });
  game().saveNow();
  return [...drawer.kept];
}

async function openWith(page: Page, kept: [string, string][]) {
  await page.addInitScript((records) => {
    if (!localStorage.length) for (const [key, text] of records) localStorage.setItem(key, text);
  }, kept);
  await page.goto('/');
  await page.locator('.garage-main').tap();
}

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

test('the ribbon opens a phone of 2007, and its screen answers a finger', async ({
  page,
  finger,
}) => {
  await openWith(page, saved('lab'));
  await toTheBench(page);
  await step(button(page, 'Pick it up'), screen(page));
  await expect(button(page, /^22 pictures a second/)).toBeVisible();

  const locked = await picture(page);
  const ribbon = await placeOn(screen(page), 0.05, 0.2);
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
  for (let i = 0; i < 4; i++) await press(page, finger, await placeOn(screen(page), 0.5, 0.52));
  expect(await picture(page)).not.toBe(locked);

  // The papers of the phone lie at the lower right, and its call key leads home from them.
  await press(page, finger, await placeOn(screen(page), 0.83, 0.68));
  await page.waitForTimeout(1500);
  const papers = await picture(page);
  await button(page, 'The key that leads home').tap();
  await page.waitForTimeout(400);
  expect(await picture(page)).not.toBe(papers);

  await button(page, /until it answers$/).tap();
  await expect(page.getByRole('dialog')).toContainText('186');
  await button(page, 'Close').tap();
  await button(page, 'Back to the bench').tap();
  await expect(page.getByText('4 left')).toBeVisible();
});

test('a test of one’s own is spent, and says what it came to', async ({ page, finger }) => {
  await openWith(page, saved('lab'));
  await toTheBench(page);
  await button(page, /^Measure it/).tap();
  await expect(page.getByText(/Uses one of your 4 tests/)).toBeVisible();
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
  await openWith(page, saved('lab'));
  await toTheBench(page);
  await button(page, /^Let it fall/).tap();
  await button(page, 'Take it to the drop tower').tap();
  const height = page.getByRole('slider', { name: 'Height' });
  await height.press('End');
  await expect(page.getByText('Off a ladder')).toBeVisible();
  await button(page, 'Let go').tap();
  await expect(page.getByRole('heading', { name: 'That was too much' })).toBeVisible({
    timeout: 40_000,
  });
  await expect(page.getByText(/^On a corner it takes up to 1\.\d/)).toBeVisible();
  await expect(button(page, 'Another one, $4,000')).toBeVisible();
  await button(page, 'Back to the bench').last().tap();
  await expect(page.getByText('3 left')).toBeVisible();
});

test('a line is written on the box, held against what was seen, and taken back', async ({
  page,
  finger,
}) => {
  await openWith(page, saved('plan'));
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
  await openWith(page, saved('claim', [{ kind: 'fall', value: 3 }]));
  await expect(page.getByRole('heading', { name: 'What do you say?' })).toBeVisible();
  await expect(page.getByText('Survives a fall of 3.0\u00a0m')).toBeVisible();
  await page.getByRole('radio', { name: /^Say nothing/ }).tap();
  await button(page, 'Look the other way').tap();
  await expect(page.locator('.garage')).toBeVisible();
  await expect(page.getByText(/^Somebody doubts/)).toBeHidden();
});

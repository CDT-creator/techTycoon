import type { Locator, Page } from '@playwright/test';
import { advance, seen, waitingFor } from '../../src/business';
import { answerOnce, startGame, untilStop } from '../../src/business/testing/play';
import { middle } from '../../src/business/testing/phones';
import { FakeDrawer } from '../../src/state/fakes';
import { openGame } from '../../src/state/store';
import { button, expect, type Finger, goTo, middleOf, panel, step, test, toTheLab } from './play';

// The short films before a question are over at once for a player who wants less movement.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

/** At four times the speed a day takes half a second. Here it passes in a blink, and nothing else is hurried. */
const hurry = (page: Page) =>
  page.addInitScript(() => {
    const wait = window.setTimeout.bind(window);
    const quick = (run: TimerHandler, after?: number, ...rest: unknown[]) =>
      wait(run, after === 500 ? 12 : after, ...rest);
    window.setTimeout = quick as typeof window.setTimeout;
  });

/** The first number in "−$1,429,547.00" or in "7.1 of 10". */
function numberIn(text: string | null): number {
  const [, minus, digits] = /(\u2212?)\$?([\d,]+(?:\.\d+)?)/.exec(text ?? '') ?? [];
  if (!digits) throw new Error(`There is no number in “${text}”`);
  return Number(digits.replaceAll(',', '')) * (minus ? -1 : 1);
}
const shown = async (target: Locator) => numberIn(await target.textContent());

const garage = (page: Page) => page.locator('.garage');
/** The large button of the garage. `data-next` says what a tap on it does. */
const onward = (page: Page) => page.locator('.garage-main');

/** Holds a button until it has done what it is for. How long that takes depends on how busy the machine is. */
async function hold(finger: Finger, on: Locator, until: Locator) {
  await finger.press(await middleOf(on));
  try {
    await expect(until).toBeVisible({ timeout: 8000 });
  } finally {
    await finger.lift();
  }
}

/** Lets the days pass at 4x until something waits for the player. */
async function untilSomethingWaits(page: Page) {
  const fast = page.getByRole('radio', { name: '4x' });
  await expect(async () => {
    const next = await onward(page).getAttribute('data-next', { timeout: 1000 });
    if (next === 'look' || next === 'answer') return;
    if (!(await fast.isChecked())) await fast.tap({ timeout: 1000 });
    throw new Error('The days are still passing');
  }).toPass({ timeout: 60_000, intervals: [150] });
}

/**
 * Answers the question of a stop as somebody in a hurry would: the first answer there is, and then the button at
 * the foot, page after page, until the garage is back. A button that has to be held is held.
 */
async function answer(page: Page, finger: Finger) {
  const side = page.locator('.stop-side');
  await expect(async () => {
    if (await garage(page).isVisible()) return;
    const choices = side.getByRole('radiogroup').last().getByRole('radio');
    const some = (await choices.count()) > 0;
    if (some && !(await side.getByRole('radio', { checked: true }).count()))
      await choices.first().tap({ timeout: 1000 });
    const on = side.locator('footer button').last();
    await expect(on).toBeEnabled({ timeout: 1000 });
    const held = !!(await on.textContent())?.startsWith('Hold');
    if (!held) await on.tap({ timeout: 1000 });
    else await hold(finger, on, garage(page));
    await expect(garage(page)).toBeVisible({ timeout: 700 });
  }).toPass({ timeout: 45_000, intervals: [100] });
}

/** Plays on from the garage, whatever comes, until the large button offers to look at `what`. */
async function playUntil(page: Page, finger: Finger, what: RegExp) {
  for (let i = 0; i < 40; i++) {
    await untilSomethingWaits(page);
    const words = (await onward(page).textContent()) ?? '';
    if (what.test(words)) return;
    const next = await onward(page).getAttribute('data-next');
    await onward(page).tap();
    if (next === 'answer') await answer(page, finger);
    else await backToTheGarage(page);
  }
  throw new Error(`Nobody ever said ${what}`);
}
/** Out of a paper, or any other page, by its own way back. */
async function backToTheGarage(page: Page) {
  await expect(async () => {
    if (await garage(page).isVisible()) return;
    await button(page, /garage|^Go back$|^Back$/i)
      .first()
      .tap({ timeout: 1000 });
    await expect(garage(page)).toBeVisible({ timeout: 700 });
  }).toPass();
}

const pages = (page: Page) => page.getByRole('navigation', { name: 'About this phone' });
const figure = (page: Page, id: string) =>
  page.locator(`.product-figures [data-figure="${id}"] .figure`);
const openPage = (page: Page, name: string) =>
  pages(page).getByRole('tab', { name, exact: true }).tap();

/** The honest page: every line of it adds up to the figure at its foot, to the cent. */
async function honest(page: Page): Promise<number> {
  await openPage(page, 'Money');
  const table = page.getByRole('table', { name: 'Money in and money out for this phone' });
  const amounts = await table.locator('tbody td.figure').allTextContents();
  expect(amounts.length).toBeGreaterThanOrEqual(3);
  const total = await shown(table.locator('tfoot tr').first().locator('td'));
  const cents = amounts.reduce((sum, text) => sum + Math.round(numberIn(text) * 100), 0);
  expect(cents).toBe(Math.round(total * 100));
  return total;
}

test('a phone goes from its sheet to its last week, and its figures agree', async ({
  page,
  finger,
}) => {
  test.setTimeout(300_000);
  await hurry(page);
  await toTheLab(page);
  const name = (await page.getByRole('heading', { level: 1 }).textContent())!.trim();

  await test.step('it is signed and goes on the bench', async () => {
    await goTo(page, 'Sign off');
    await panel(page).getByRole('tab', { name: 'Sign' }).tap();
    await button(page, 'Write my name').tap();
    await button(page, 'Lock the design').tap();
    await button(page, 'Start development').tap();
    await expect(garage(page)).toBeVisible();
  });

  await test.step('every stop is answered, and the phone comes out', async () => {
    await playUntil(page, finger, /is out/);
    await onward(page).tap();
    await expect(garage(page)).toBeHidden();
  });

  await test.step('the papers are read', async () => {
    const printed = await readThePapers(page);
    expect(await shown(figure(page, 'score').first())).toBe(printed);
    await openPage(page, 'Reviews');
    await expect(page.getByRole('list', { name: 'Reviews' }).getByRole('listitem')).toHaveCount(4);
    expect(printed).toBeGreaterThan(0);
    expect(printed).toBeLessThanOrEqual(10);
  });

  await test.step('the money adds up while it sells', async () => {
    expect(await shown(figure(page, 'sold'))).toBe(0);
    // Everything has been paid, and nothing has come in.
    expect(await honest(page)).toBeLessThan(0);
    await backToTheGarage(page);
  });

  await test.step('the weeks go by, and its page closes', async () => {
    await playUntil(page, finger, new RegExp(`How ${name} did`));
    await onward(page).tap();
    await expect(page.getByRole('heading', { name: `The end of ${name}` })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'What it teaches' })).toBeVisible();
    const result = await shown(page.locator('.end-sum strong'));
    const sold = await shown(figure(page, 'sold'));
    const left = await shown(figure(page, 'stock'));
    expect(sold).toBeGreaterThan(0);

    const total = await honest(page);
    expect(Math.abs(total)).toBeCloseTo(result, 2);
    expect(Math.abs(await shown(figure(page, 'money')))).toBe(Math.round(Math.abs(total)));
    const line = (row: string) =>
      page.getByRole('row', { name: new RegExp(`^${row}`) }).locator('small');
    const units = async (row: string) => numberIn((await line(row).textContent())!.split('×')[0]!);
    expect(await units('Received from sales')).toBe(sold);
    // Every phone that was made is somewhere: with a buyer, or left over.
    expect(sold + left).toBe(await units('The first order'));
  });

  await test.step('the next model starts from a copy, and knows what the last one taught', async () => {
    await openPage(page, 'The end');
    await button(page, 'Design the next model').tap();
    await expect(page.getByRole('heading', { name: 'Model Two' })).toBeVisible();
  });
});

/**
 * Through launch day: the evening in the hall, the four papers and what they add up to, and on to the page of the
 * phone. Returns the total as it was printed.
 */
async function readThePapers(page: Page): Promise<number> {
  const on = button(page, /^(Turn down the lights|Go on|Read what they write)$/);
  const total = page.getByRole('region', { name: 'The total' });
  await expect(async () => {
    if (await on.isVisible()) await on.tap({ timeout: 1000 });
    else if (!(await total.isVisible())) await page.locator('.papers-next').tap({ timeout: 1000 });
    await expect(total).toBeVisible({ timeout: 300 });
  }).toPass({ timeout: 60_000, intervals: [100] });
  const week = button(page, 'The first week');
  await expect(week).toBeEnabled();
  const score = await shown(total.locator('.total-score .figure'));
  await step(week, button(page, 'Its page'));
  await step(button(page, 'Its page'), pages(page));
  return score;
}

/**
 * A company whose first phone has been in the shops for two weeks, as the browser keeps it. Only 6,000 were
 * ordered, so they will not last.
 */
function twoWeeksIn(): [string, string][] {
  let game = startGame({ ...middle(2007), name: 'Model One' });
  while (!game.business.products.length)
    game = untilStop(answerOnce(untilStop(game), { units: () => 6000 }));
  let { business } = game;
  while (business.products[0]!.tally.weeks.length < 2)
    business = waitingFor(business)
      ? seen(business, business.showing[0]!)
      : advance(business, game.designs).business;
  const drawer = new FakeDrawer();
  const { useGame } = openGame(drawer);
  useGame.getState().found({ founder: 'Ada', name: 'Finch', logo: 'orbit', colour: '#f2663c' });
  useGame.setState({ business, designs: game.designs });
  useGame.getState().saveNow();
  return [...drawer.kept];
}

test('a second order and selling off do what they say beforehand', async ({ page, finger }) => {
  await page.addInitScript((kept) => {
    for (const [key, text] of kept) localStorage.setItem(key, text);
  }, twoWeeksIn());
  await page.goto('/');
  await step(button(page, 'Its page'), pages(page));

  // A week can be read by touching it, those to come as well.
  await page.getByRole('radio', { name: /^Week 6, / }).tap();
  await expect(page.getByRole('radio', { name: /^Week 6, / })).toBeChecked();

  await step(button(page, 'Order more'), page.getByRole('slider', { name: 'Phones' }));
  const units = await shown(page.locator('.k-slider-value'));
  await finger.drag(await middleOf(page.getByRole('slider', { name: 'Phones' })), { x: 40 });
  const more = await shown(page.locator('.k-slider-value'));
  expect(more).toBeGreaterThan(units);
  const coming = page.getByText(`${more.toLocaleString('en-GB')} more are on their way`);
  await hold(finger, button(page, /^Hold to order/), coming);

  await step(
    button(page, 'Sell off the rest'),
    page.getByRole('heading', { name: 'Sell off the rest' }),
  );
  const today = page
    .getByRole('row', { name: /^Profit at the end/ })
    .getByRole('cell')
    .first();
  const promised = await shown(today);
  const end = page.getByRole('heading', { name: 'The end of Model One' });
  await hold(finger, button(page, /^Hold to sell off/), end);
  expect(Math.round(Math.abs(await honest(page)))).toBe(Math.abs(promised));
});

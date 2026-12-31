import { type CDPSession, expect, type Locator, type Page, test as base } from '@playwright/test';

export { expect };

interface Spot {
  x: number;
  y: number;
}

/** A finger by its number, for when there are two. */
interface Touching extends Spot {
  id: number;
}

/** Seconds between two moves of a finger, and how long it lies still before it lifts. */
const MOVE = 0.016;
const STILL = 0.1;

/**
 * One finger on the glass, sent as real touches so that the browser scrolls and cancels as on a phone. A second
 * finger may come down beside it.
 */
export class Finger {
  /** The time the browser is told, so a drag takes as long as a real one without anyone waiting. */
  private clock = 0;

  constructor(private readonly touch: CDPSession) {}

  private send(type: 'touchStart' | 'touchMove' | 'touchEnd', on: Touching[] = [], after = MOVE) {
    this.clock = Math.max(this.clock + after, Date.now() / 1000);
    return this.touch.send('Input.dispatchTouchEvent', {
      type,
      timestamp: this.clock,
      touchPoints: on,
    });
  }
  press = (at: Spot) => this.send('touchStart', [{ ...at, id: 0 }]);
  moveTo = (at: Spot, after?: number) => this.send('touchMove', [{ ...at, id: 0 }], after);
  /** A second finger, while the first one lies at `first`. */
  pressBeside = (first: Spot, at: Spot) =>
    this.send('touchStart', [
      { ...first, id: 0 },
      { ...at, id: 1 },
    ]);
  /** Lifts the second finger again. The first one stays. */
  liftBeside = (at: Spot) => this.send('touchEnd', [{ ...at, id: 1 }]);
  /** Lifts whatever is down. */
  lift = () => this.send('touchEnd');

  /** Lets go only once it lies still. A flick would run on, and the next tap would only stop it. */
  async drag(from: Spot, by: Partial<Spot>, steps = 10) {
    const { x = 0, y = 0 } = by;
    await this.press(from);
    for (let i = 1; i <= steps; i++)
      await this.moveTo({ x: from.x + (x * i) / steps, y: from.y + (y * i) / steps });
    await this.moveTo({ x: from.x + x, y: from.y + y }, STILL);
    await this.lift();
  }
}

/** The middle of something, once it is in sight and standing still. */
export async function middleOf(target: Locator): Promise<Spot> {
  await target.scrollIntoViewIfNeeded();
  const box = (await target.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

interface Fixtures {
  finger: Finger;
  /** Fails a test in which the game complained, whatever else went right. */
  quiet: void;
}

export const test = base.extend<Fixtures>({
  finger: async ({ page }, use) => {
    await use(new Finger(await page.context().newCDPSession(page)));
  },
  quiet: [
    async ({ page }, use) => {
      const complaints: string[] = [];
      page.on('pageerror', (e) => complaints.push(e.message));
      page.on('console', (m) => m.type() === 'error' && complaints.push(m.text()));
      await use();
      expect(complaints, 'errors in the console').toEqual([]);
    },
    { auto: true },
  ],
});

export const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: true });

/**
 * Taps a button and sees what it leads to. The game lets by the second of two quick taps on one
 * spot when something new has come up there, as it does in the opening, so then it taps again.
 */
export async function step(from: Locator, to: Locator) {
  await expect(async () => {
    if (await from.isVisible()) await from.tap({ timeout: 1000 });
    await expect(to).toBeVisible({ timeout: 1000 });
  }).toPass();
}

interface Company {
  founder?: string;
  name?: string;
  /** The year it opens: the first one of the game, unless it is to be the last. */
  year?: 'first' | 'last';
}

/** Through the opening with the names it suggests, or with names of your own, to its first morning. */
export async function openDoors(page: Page, { founder = '', name = '', year }: Company = {}) {
  const call = button(page, /^Call it/);
  if (founder) await page.getByRole('textbox', { name: 'Your name' }).fill(founder);
  await step(button(page, new RegExp(`^Continue as ${founder}`)), call);
  if (name) await page.getByRole('textbox', { name: 'Company name' }).fill(name);
  await step(call, button(page, 'Open for business'));
  await step(button(page, 'Open for business'), page.getByRole('heading', { name: 'Opening day' }));
  if (year === 'last') await page.getByRole('slider', { name: 'Year' }).press('End');
  await step(button(page, /^Open on 1 January/), firstPlace(page));
}
/** The chalk on the empty bench, where the first phone of a company will stand. */
export const firstPlace = (page: Page) => button(page, /Your first phone goes here/);

/** Through the opening and the empty garage to the choice of the first phone. */
export async function openCompany(page: Page, company: Company = {}) {
  await openDoors(page, company);
  await step(firstPlace(page), page.getByRole('heading', { name: 'A new phone' }));
}

/** From the choice of a new phone, as it is set, to the lab. */
export async function startPhone(page: Page) {
  const take = button(page, 'Take it to the lab');
  await step(button(page, /who is it for/), take);
  await step(take, rail(page));
}

/** From an empty game to an ordinary phone in the lab, by the shortest way. */
export async function toTheLab(page: Page, company: Company = {}) {
  await page.goto('/');
  await openCompany(page, company);
  await startPhone(page);
}

export const rail = (page: Page) => page.getByRole('navigation', { name: 'Places in the lab' });
export const panel = (page: Page) => page.getByRole('tabpanel');
/** What the design means, in real units: hours, grams, dollars. */
export const figures = (page: Page) => page.getByRole('list', { name: 'What this design means' });

/** Walks to a bench, and to one of its pages. */
export async function goTo(page: Page, bench: string, on?: string) {
  await rail(page).getByRole('tab', { name: bench }).tap();
  if (on) await panel(page).getByRole('tab', { name: on, exact: true }).tap();
}

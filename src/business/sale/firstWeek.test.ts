import { expect, it } from 'vitest';
import { template } from '../../design/templates';
import { advance, waitingFor } from '../advance';
import { opened } from '../open';
import { comesOut } from '../testing/launched';
import { middle } from '../testing/phones';
import { answered, startGame, type Style, untilStop, seenNow } from '../testing/play';
import { replyTo } from '../trials/claims';
import { firstWeekOf } from './firstWeek';

const STYLES: Style[] = [
  {},
  { price: 1.3 },
  { price: 0.8, rounds: 3 },
  { rush: true, campaign: 'large' },
  { units: () => 1000 },
  { units: (likely) => likely * 1.6 },
];

it.each([2007, 2016, 2024])('what is said on the evening of a launch comes true, in %i', (year) => {
  for (const [i, style] of STYLES.entries()) {
    let game = startGame(middle(year), i * 13 + 5);
    while (!game.business.products.length) {
      game = untilStop(game);
      const waiting = waitingFor(game.business);
      if (waiting?.for === 'answer') game = answered(game, waiting.stop, style);
    }
    const [launched] = game.business.products;
    const told = firstWeekOf(launched!);
    const { low, high } = told.week.forecast;
    // Whole phones are counted, so either end may be off by one.
    expect(told.week.wanted).toBeGreaterThanOrEqual(Math.floor(low));
    expect(told.week.wanted).toBeLessThanOrEqual(Math.ceil(high));

    let { business } = game;
    for (let day = 0; day < 7; day++) {
      while (business.showing.length) business = seenNow(business);
      business = advance(business, game.designs).business;
    }
    const { tally } = business.products[0]!;
    expect(tally.weeks).toEqual([told.week.sold]);
    expect(tally.fans).toBe(told.fans);
    expect(told.emptyIn === null).toBe(told.ahead.missed === 0);
  }
});

it('says when an answer about the box can still change it', () => {
  const luck = { price: 1, bugs: 2, rounds: 1, shipsFault: false, when: 0.4 };
  const design = template(2012, 'middle');
  const after = (claims: number | null) => comesOut(opened(2012, 8), design, { ...luck, claims });
  for (const claims of [null, 0.7])
    expect(firstWeekOf(after(claims).products[0]!).doubted).toBe(false);

  const business = after(1.4);
  const told = firstWeekOf(business.products[0]!);
  expect(told.doubted).toBe(true);
  const changed = (['own', 'silent', 'insist'] as const).map((reply) => {
    const { products } = replyTo(business, design, reply)!.business;
    const then = firstWeekOf(products[0]!);
    expect(then.doubted).toBe(false);
    return then.week.sold !== told.week.sold;
  });
  expect(changed).toContain(true);
});

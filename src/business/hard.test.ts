/**
 * How hard the game is, measured by three people who play it for years: one who takes whatever is offered, one who
 * wants everything at once, and one who reads the screens. When a rule or a price changes, these say who it hits.
 */
import { describe, expect, it } from 'vitest';
import type { BuyerId } from '../design/types';
import { waitingFor } from './advance';
import { askMarket } from './decide';
import { outlookOf } from './outlook';
import { campaigns, planOf } from './plan';
import { answersFor, priceDial } from './price/answers';
import { benchOf, type Game, take } from './testing/play';
import { accepting, careless, type Life, live, type Player } from './testing/players';
import { thoughtful } from './testing/thoughtful';

/** The four years that the game is balanced for. */
const YEARS = [2007, 2012, 2018, 2024];
const seeds = (count: number) => Array.from({ length: count }, (_, i) => 13 + i * 7919);
const share = <T>(list: readonly T[], of: (item: T) => boolean) =>
  list.filter(of).length / list.length;
const middleOf = (list: number[]) => list.toSorted((a, b) => a - b)[list.length >> 1]!;
const START = 2_500_000_00;

const lives = (player: Player, year: number, count: number, years = 3) =>
  seeds(count).map((seed) => live(player, year, seed, years));
/** Money of its own, whatever the bank has lent. */
const isAlive = ({ stuck, worth }: Life) => !stuck && worth.at(-1)! > 0;

describe('whoever takes what is offered', () => {
  const all = YEARS.map((year) => lives(accepting, year, 16));

  it('loses money on about one phone in four, and never on the first', () => {
    for (const [i, years] of all.entries()) {
      const lost = share(
        years.flatMap((l) => l.profits),
        (p) => p < 0,
      );
      expect(lost, `${YEARS[i]}`).toBeGreaterThan(0.17);
      expect(lost, `${YEARS[i]}`).toBeLessThan(0.36);
      expect(share(years, (l) => l.profits[0]! < 0)).toBeLessThan(0.1);
    }
  });

  it('is still there after three years in about three cases of four, and grows in none', () => {
    const alive = share(all.flat(), isAlive);
    expect(alive).toBeGreaterThan(0.6);
    expect(alive).toBeLessThan(0.9);
    for (const years of all)
      expect(middleOf(years.map((l) => l.worth.at(-1)!))).toBeLessThan(START);
  });

  it('is never ended by one flop', () => {
    for (const { stuck, profits } of all.flat())
      if (stuck) expect(share(profits, (p) => p < 0) * profits.length).toBeGreaterThan(1);
  });
}, 40_000);

it('whoever wants everything at once owes the bank within two years', () => {
  for (const year of YEARS)
    for (const { stuck, owedOn } of lives(careless, year, 6, 2))
      expect(stuck || (owedOn !== null && owedOn < 731), `${year}`).toBe(true);
}, 40_000);

describe('whoever reads the screens', () => {
  it('seldom loses, and has three to eight times the money after three years', () => {
    for (const year of YEARS) {
      const [life] = lives(thoughtful, year, 1);
      const { profits, worth } = life!;
      expect(isAlive(life!)).toBe(true);
      expect(
        share(profits, (p) => p < 0),
        `${year}`,
      ).toBeLessThan(0.25);
      expect(worth.at(-1)! / START, `${year}`).toBeGreaterThan(2.5);
      expect(worth.at(-1)! / START, `${year}`).toBeLessThan(9);
    }
  }, 60_000);

  it('has tens of times the money after ten years, and never hundreds', () => {
    const [{ worth }] = lives(thoughtful, 2007, 1, 10) as [Life];
    expect(worth.at(-1)! / START).toBeGreaterThan(8);
    expect(worth.at(-1)! / START).toBeLessThan(60);
  }, 60_000);
});

describe('no recipe is right everywhere', () => {
  /** Every price and every plan that a player met. */
  const met: { stop: string; game: Game }[] = [];
  const watched = (player: Player): Player => ({
    ...player,
    answer: (game, stop) => {
      met.push({ stop, game });
      return player.answer(game, stop);
    },
  });
  for (const year of YEARS) {
    live(watched(accepting), year, 101, 2);
    live(watched(thoughtful), year, 101, 1);
  }
  const at = (stop: string) => met.filter((m) => m.stop === stop).map((m) => m.game);

  it('neither the fair price nor a low or a high one, once the buyers have been asked', () => {
    const right = { low: 0, fair: 0, high: 0 };
    const games = at('price');
    for (const game of games) {
      const job = benchOf(take(game, askMarket(benchOf(game))));
      const outlook = outlookOf(job);
      const answer = answersFor(job, outlook, 'none');
      const { price: fair } = outlook.fair;
      const { min, max } = priceDial(fair);
      let best = { price: fair, profit: answer(fair).profit.middle };
      for (let price = min; price <= max; price += 2) {
        const profit = answer(price).profit.middle;
        if (profit > best.profit) best = { price, profit };
      }
      const by = best.price / fair - 1;
      right[by < -0.02 ? 'low' : by > 0.02 ? 'high' : 'fair']++;
    }
    expect(games.length).toBeGreaterThan(30);
    for (const [which, times] of Object.entries(right)) {
      expect(times / games.length, which).toBeGreaterThan(0.1);
      expect(times / games.length, which).toBeLessThan(0.62);
    }
  }, 40_000);

  it('nor one campaign, nor none', () => {
    const best = at('plan').map((game) => {
      const { campaigns: cards } = planOf(benchOf(game));
      const gain = (id: (typeof campaigns)[number]) => cards[id].margin - cards[id].cost;
      return campaigns.reduce((a, b) => (gain(b) > gain(a) ? b : a));
    });
    for (const id of campaigns)
      expect(
        share(best, (b) => b === id),
        id,
      ).toBeLessThan(0.6);
    expect(new Set(best).size).toBe(4);
  });
});

it('a fair price is safe for the first plain phone of a company, and for no other', () => {
  let game = live(accepting, 2007, 13, 1).game;
  expect(game.business.products.length).toBeGreaterThan(2);
  const group: BuyerId = 'everyday';
  const { willPay, unsure } = outlookOf(first(game), group);
  expect(unsure.first).toBe(true);
  expect(willPay.low).toBe(willPay.middle);
  expect(willPay.high).toBeGreaterThan(willPay.middle);
  game = live(accepting, 2008, 13, 1).game;
  const later = game.business.project && outlookOf(benchOf(game), group);
  if (later) expect(later.willPay.low).toBeLessThan(later.fair.price);
});
/** The first phone of a company, on the bench once more. */
function first(game: Game) {
  let caught: Game | null = null;
  live(
    {
      ...accepting,
      answer: (g, stop) => {
        if (stop === 'price') caught ??= g;
        return accepting.answer(g, stop);
      },
    },
    game.business.opened,
    game.business.seed,
    1,
  );
  expect(waitingFor(caught!.business)).toMatchObject({ stop: 'price' });
  return benchOf(caught!);
}

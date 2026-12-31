import { describe, expect, it } from 'vitest';
import { advance, waitingFor } from '../advance';
import { reorder } from '../decide';
import { totalOf } from '../money';
import { packed } from '../pack';
import { repairBusiness } from '../repair';
import { middle } from '../testing/phones';
import { answered, type Game, startGame, type Style, untilStop, seenNow } from '../testing/play';
import { aheadOf, tiedIn, weeksOf } from './ahead';
import { reorderPlan } from './again';
import { pageOf, prospectOf } from './page';
import { soldBy } from './week';

const phoneOf = ({ business }: Game) => business.products[0]!;

/** A phone in the shops, on the morning after its launch. */
function launched(seed: number, style: Style, year = 2007): Game {
  let game = startGame(middle(year), seed);
  while (!game.business.products.length) {
    game = untilStop(game);
    const waiting = waitingFor(game.business);
    if (waiting?.for === 'answer') game = answered(game, waiting.stop, style);
  }
  return { ...game, business: seenNow(game.business) };
}
function days(game: Game, count: number): Game {
  let { business } = game;
  for (let i = 0; i < count; i++) {
    while (business.showing[0] && business.showing[0].kind !== 'closed')
      business = seenNow(business);
    business = advance(business, game.designs).business;
  }
  return { ...game, business };
}
const toTheEnd = (game: Game) => days(game, 24 * 7);

const ORDERS: Style[] = [
  { units: (middle) => middle },
  { units: () => 2000 },
  { units: (middle) => middle * 2 },
  { units: (middle) => middle * 0.6, price: 1.1 },
];

describe('a sale, looked at from its middle', () => {
  it('ends as the look ahead said, to the cent', () => {
    ORDERS.forEach((style, i) => {
      const game = days(launched(i + 1, style, i % 2 ? 2007 : 2016), 30);
      const said = aheadOf(phoneOf(game));
      const product = phoneOf(toTheEnd(game));
      expect(totalOf(product.sums)).toBe(said.profit);
      expect([soldBy(product.tally), product.cleared, product.tally.fans]).toEqual([
        said.sold,
        said.left,
        said.fans,
      ]);
      expect(aheadOf(product)).toMatchObject({ weeks: [], profit: said.profit });
    });
  });

  it('tells every week once, and every week lies in its forecast', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const game = days(launched(seed, ORDERS[seed % 4]!, 2007 + seed), 40);
      const now = weeksOf(phoneOf(game));
      const product = phoneOf(toTheEnd(game));
      const then = weeksOf(product);
      expect(now.map((w) => w.sold)).toEqual(then.map((w) => w.sold));
      expect(now.map((w) => w.stock)).toEqual(then.map((w) => w.stock));
      expect(now.filter((w) => w.over)).toHaveLength(5);
      expect(then.every((w) => w.over)).toBe(true);
      for (const { wanted, forecast } of now) {
        // A phone is a whole one, and the forecast is not.
        expect(wanted).toBeGreaterThanOrEqual(Math.floor(forecast.low));
        expect(wanted).toBeLessThanOrEqual(Math.ceil(forecast.high) + 1);
      }
      expect(then.reduce((sum, w) => sum + w.wanted - w.sold, 0)).toBe(product.tally.missed);
    }
  });

  it('keeps the weeks a sale never had when it is cut short', () => {
    const game = days(launched(1, {}), 30);
    const product = { ...phoneOf(game), closed: game.business.day };
    expect(weeksOf(product).filter((w) => w.over)).toHaveLength(4);
    expect(weeksOf(product)).toHaveLength(16);
    expect(weeksOf(product).at(-1)).toMatchObject({ sold: 0, wanted: 0, over: false });
  });

  it('says what is tied up in stock', () => {
    const product = phoneOf(days(launched(1, {}), 15));
    const { stock } = product.tally;
    expect(tiedIn(product)).toMatchObject({ phones: stock, cost: stock * product.unitCost });
    const more = { ...product, coming: { units: 2000, arrives: 9999 } };
    const dear = Math.round(product.unitCost * 1.05);
    expect(tiedIn(more).cost).toBe(stock * product.unitCost + 2000 * dear);
    expect(tiedIn({ ...product, closed: 1 }).cost).toBe(0);
  });
});

describe('a second order', () => {
  const soldOut = days(launched(3, { units: () => 4000 }), 14);

  it('does what was said of it, the empty weeks before it arrives included', () => {
    const plan = reorderPlan(phoneOf(soldOut), soldOut.business)!;
    expect(plan.short).toBeGreaterThan(1000);
    expect(plan.without.left).toBe(0);
    const answer = plan.at(plan.suits);
    expect(answer.gain).toBeGreaterThan(0);

    const business = reorder(soldOut.business, phoneOf(soldOut).design, plan.suits)!.business;
    const signed: Game = { ...soldOut, business };
    expect(aheadOf(phoneOf(signed)).profit).toBe(answer.end.profit);
    expect(prospectOf(phoneOf(signed)).end.sold).toBe(answer.end.sold);
    const product = phoneOf(toTheEnd(signed));
    expect(totalOf(product.sums)).toBe(answer.end.profit);
    expect(product.came).toEqual([{ units: plan.suits, arrives: answer.arrives }]);
    expect(weeksOf(product).find((w) => w.came)).toMatchObject({
      week: answer.week,
      came: plan.suits,
    });
    expect(pageOf(product).lines.find((l) => l.kind === 'reorder')).toMatchObject({
      count: plan.suits,
      each: answer.each,
      amount: -answer.cost,
    });
  });

  it('is remembered in a save, before and after its sale is over', () => {
    const { suits } = reorderPlan(phoneOf(soldOut), soldOut.business)!;
    const business = reorder(soldOut.business, phoneOf(soldOut).design, suits)!.business;
    const signed: Game = { ...soldOut, business };
    for (const game of [days(signed, 25), toTheEnd(signed)]) {
      const saved: unknown = JSON.parse(JSON.stringify(packed(game.business)));
      const read = repairBusiness(saved, game.designs)!;
      expect(weeksOf(read.products[0]!)).toEqual(weeksOf(phoneOf(game)));
    }
  });

  it('costs more than it brings when nobody is short of phones, and says so', () => {
    const game = days(launched(1, { units: (middle) => middle * 1.5 }), 14);
    const plan = reorderPlan(phoneOf(game), game.business)!;
    expect(plan.short).toBe(0);
    expect(plan.at(plan.least).gain).toBeLessThan(0);
    const late = days(game, 77);
    expect(reorderPlan(phoneOf(late), late.business)).toBeNull();
  });
});

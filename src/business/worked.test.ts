import { describe, expect, it } from 'vitest';
import { figuresOf } from '../design/worked';
import type { PhoneDesign } from '../design/types';
import { advance, waitingFor } from './advance';
import { today } from './calendar';
import { answerLab, askMarket, order, setPrice, settlePrice } from './decide';
import { shareOf } from './market';
import { totalOf } from './money';
import { outlookOf } from './outlook';
import { orderAt, planOf } from './plan';
import { appealOf, priceFactor, valueAt } from './points';
import { answersFor } from './price/answers';
import { reviewOf } from './review';
import { whole } from './rounding';
import { pageOf } from './sale/page';
import { eachOf, newTally, playOut, sellWeek, wantedIn } from './sale/week';
import { middle, seedWhere } from './testing/phones';
import { answered, benchOf, type Game, startGame, take, untilStop, seenNow } from './testing/play';
import type { Deal } from './types';
import { wordOf } from './outlook';
import { firstRound } from './work/bugCount';
import { firstSample } from './work/sample';
import { troubleOf } from './work/troubles';

/** The worked launch of docs/GAME_DESIGN.md, section 8: Model One, $120.00 to make. */
const MODEL_ONE: Deal = {
  price: 240,
  unitCost: 120_00,
  score: 7.1,
  reliability: 1.2,
  wear: 0,
  demand: 12_480,
};
/** Tooling, one round of tests, the market test and a medium campaign. */
const BEFORE = 240_000_00;
const profit = (deal: Deal, units: number) =>
  playOut(deal, newTally(units)).earned - units * deal.unitCost - BEFORE;

/** The middle phone of 2007 with half a millimetre to spare, trimmed to cost exactly $120.00. */
function modelOne(): PhoneDesign {
  const phone = middle(2007);
  const roomy = { ...phone, body: { ...phone.body, thickness: phone.body.thickness + 0.5 } };
  for (let room = 0; room <= 1; room += 0.001) {
    const design: PhoneDesign = { ...roomy, box: { ...roomy.box, tray: 'pulp', room } };
    if (figuresOf(design).cost.total === 120) return design;
  }
  throw new Error('No box brings it to $120.00');
}
/**
 * A prototype that works, or one with something wrong, then four bugs that hide, nothing wrong at the factory, and
 * buyers who agree with the reviewers.
 */
const ordinaryLuck = (design: PhoneDesign, works: boolean) =>
  seedWhere(
    (seed) =>
      !troubleOf(design, seed) === works &&
      firstRound(design, seed).hidden.length === 4 &&
      firstSample(design, { seed }).answer === 'clean' &&
      wordOf({ seed }, design, 'everyday') === 0,
  );

describe('the worked launch, with its own round figures', () => {
  it('sells what the table says, week by week', () => {
    // prettier-ignore
    const weeks = [2022, 1719, 1461, 1242, 1056, 897, 763, 648, 551, 468, 398, 338, 288, 244, 208, 177];
    let tally = newTally(14_000);
    let phoneWeeks = 0;
    for (const sold of weeks) {
      tally = sellWeek(MODEL_ONE, tally).tally;
      expect(tally.weeks.at(-1)).toBe(sold);
      phoneWeeks += tally.stock;
    }
    expect(tally).toMatchObject({ stock: 1520, missed: 0, returned: 0, repaired: 749, fans: 1161 });
    expect(phoneWeeks).toBe(79_023);
    expect(profit(MODEL_ONE, 14_000)).toBe(498_449_10);
  });

  it('comes out to the cent when it is played from the opening to the last week', () => {
    const design = modelOne();
    let game = startGame(design, ordinaryLuck(design, true));
    const at: Record<string, number> = {};
    const stopAt = (stop: Parameters<typeof answered>[1]) => {
      game = untilStop(game);
      expect(waitingFor(game.business)).toMatchObject({ for: 'answer', stop });
      at[stop] = game.business.day;
    };
    const cash = () => game.business.money.cash / 100;

    stopAt('prototype');
    game = answered(game, 'prototype', {});
    stopAt('lab');
    expect(cash()).toBe(2_475_000);
    game = take(game, answerLab(benchOf(game), 'plan'));
    stopAt('sample');
    expect(cash()).toBe(2_325_000);
    game = answered(game, 'sample', {});

    stopAt('price');
    const outlook = outlookOf(benchOf(game));
    expect(outlook.fair).toMatchObject({ price: 240, fit: 2.4 });
    expect(outlook.score(240).middle).toBe(7.1);
    expect(outlook.rating(240)).toEqual({ low: 6.6, middle: 7.1, high: 7.6 });
    expect(outlook.phones(240, 'medium')).toEqual({ low: 10_560, middle: 12_480, high: 14_880 });
    game = take(game, askMarket(benchOf(game)));
    const answer = answersFor(benchOf(game))(240);
    expect(answer).toMatchObject({ received: 192_00, shops: 48_00, margin: 72_00 });
    // To cover the $160,000 of one-off costs so far.
    expect(answer.breakEven).toBe(2223);
    game = take(game, settlePrice(benchOf(game)));

    stopAt('plan');
    const plan = planOf(benchOf(game));
    expect(plan.campaigns.medium.cost).toBe(80_000_00);
    expect(plan.campaigns.medium.adds).toBe(plan.campaigns.medium.margin / 72_00);
    expect(plan).toMatchObject({ unitCost: 120_00, tooMany: 72_00, tooFew: 72_00 });
    const signing = orderAt(plan, 14_000, 'medium');
    expect(signing).toMatchObject({ cost: 1_680_000_00, payback: 10_000, refused: null });
    game = take(game, order(benchOf(game), 14_000, 'medium'));
    expect(cash()).toBe(630_000);
    expect(at).toEqual({ prototype: 10, lab: 20, sample: 30, price: 40, plan: 45 });

    game = untilStop(game);
    expect(waitingFor(game.business)).toMatchObject({ showing: { kind: 'launch' } });
    expect(game.business.day).toBe(60);
    expect(today(game.business)).toMatchObject({ day: 2, month: 3, year: 2007 });
    const [launched] = game.business.products;
    expect(launched).toMatchObject({ score: 7.1, demand: 12_480, price: 240 });
    expect(launched!.parts).toEqual({ fit: 2.4, value: 3, reliability: 1.2, design: 0.5 });
    // Pay went out on 31 January and 28 February, before the launch on 2 March.
    expect(cash()).toBe(520_000);

    game = untilStop({ ...game, business: seenNow(game.business) });
    const [sold] = game.business.products;
    expect(sold!.closed! - sold!.launched).toBe(112);
    const page = pageOf(sold!);
    expect(Object.fromEntries(page.lines.map((l) => [l.kind, l.amount]))).toEqual({
      sales: 2_396_160_00,
      clearance: 72_960_00,
      production: -1_680_000_00,
      tooling: -120_000_00,
      test: -25_000_00,
      market: -15_000_00,
      campaign: -80_000_00,
      storage: -23_706_90,
      repairs: -26_964_00,
    });
    expect(page.profit).toBe(498_449_10);
    // The product's profit less five months of pay and rent, which are the company's.
    expect(game.business.money.cash).toBe(2_848_449_10);
    expect(game.business.fans).toBe(1161);
    expect(shareOf(game.business, 2007)).toBeCloseTo(0.0507, 4);
  });
});

describe('the three tables of section 8', () => {
  it('the same phone at other prices', () => {
    // price, score, demand, margin, demand x margin
    const table = [
      [192, 7.1, 18_720, 33.6, 628_992],
      [228, 7.1, 13_828, 62.4, 862_867],
      [240, 7.1, 12_480, 72, 898_560],
      [252, 6.8, 10_231, 81.6, 834_850],
      [264, 6.5, 8_430, 91.2, 768_816],
      [360, 4.1, 1_413, 168, 237_384],
    ] as const;
    for (const [price, score, demand, margin, both] of table) {
      const marked = 4.1 + valueAt(price, 240);
      expect(marked).toBeCloseTo(score, 6);
      expect(whole(24_000 * appealOf(marked) * priceFactor(price, 240))).toBe(demand);
      const each = eachOf({ price, unitCost: 120_00 });
      expect(each.margin).toBe(whole(margin * 100));
      expect(whole((demand * each.margin) / 100)).toBe(both);
    }
  });

  it('the same phone at other scores', () => {
    // score, demand, left, profit, fans, reliability
    const table = [
      [3.5, 2_100, 11_900, -1_035_038, -32, 0.6],
      [4.9, 4_620, 9_380, -668_199, 125, 0.9],
      [6, 8_400, 5_600, -97_494, 504, 1],
      [7.1, 12_480, 1_520, 498_449, 1_161, 1.2],
      [8, 16_800, 0, 732_813, 1_680, 1.5],
      [9, 21_600, 0, 744_813, 2_100, 1.8],
    ] as const;
    for (const [score, demand, left, earned, fans, reliability] of table) {
      expect(whole(24_000 * appealOf(score))).toBe(demand);
      const deal = { ...MODEL_ONE, score, demand, reliability };
      expect(playOut(deal, newTally(14_000))).toMatchObject({ left, fans });
      // The table was worked out with fractions of phones in the warehouse, and the game counts
      // whole ones, so two of its rows are a few dollars of storage apart.
      expect(Math.abs(profit(deal, 14_000) / 100 - earned)).toBeLessThan(4);
    }
    expect(
      playOut({ ...MODEL_ONE, score: 4.9, demand: 4_620, reliability: 0.9 }, newTally(1)),
    ).toMatchObject({ sold: 1 });
    const returned = sellAll({ ...MODEL_ONE, score: 4.9, demand: 4_620, reliability: 0.9 });
    expect(returned).toMatchObject({ returned: 152, repaired: 347 });
  });

  it('a cautious order still earns with a bad phone, and a dear price never does', () => {
    const poor = { ...MODEL_ONE, score: 4.9, demand: 4_620, reliability: 0.9 };
    expect(whole(profit(poor, 4_620) / 100)).toBe(52_185);
    const dear = { ...MODEL_ONE, price: 360, score: 4.1, demand: 1_413 };
    expect(profit(dear, 14_000)).toBeLessThan(-990_000_00);
  });

  it('weekly sales: the first week, the first eight and a sale that runs out', () => {
    const share = (n: number) =>
      Array.from({ length: n }, (_, i) => wantedIn(i + 1, MODEL_ONE)).reduce((a, b) => a + b, 0) /
      12_480;
    expect(share(1)).toBeCloseTo(0.162, 3);
    expect(share(8)).toBeCloseTo(0.786, 3);
    expect(share(16)).toBe(1);
    const weeksUntilEmpty = (score: number, demand: number) => {
      let tally = newTally(14_000);
      while (tally.stock) tally = sellWeek({ ...MODEL_ONE, score, demand }, tally).tally;
      return tally.weeks.length;
    };
    expect([weeksUntilEmpty(8, 16_800), weeksUntilEmpty(9, 21_600)]).toEqual([10, 6]);
  });
});

function sellAll(deal: Deal) {
  let tally = newTally(14_000);
  for (let week = 0; week < 16; week++) tally = sellWeek(deal, tally).tally;
  return tally;
}

describe('the real middle phone of 2007', () => {
  it('scores 7.1 on plan, at the fair price, with four bugs left', () => {
    const design = middle(2007);
    const seed = ordinaryLuck(design, false);
    let game: Game = startGame(design, seed);
    for (let i = 0; i < 8 && !game.business.products.length; i++) {
      game = untilStop(game);
      const waiting = waitingFor(game.business);
      if (waiting?.for === 'answer')
        game = answered(game, waiting.stop, { prototype: 'pay', units: () => 14_000 });
    }
    const [product] = game.business.products;
    expect(product).toMatchObject({ score: 7.1, price: 240, fair: 240 });
    expect(product!.bugs).toHaveLength(4);
    // The part made to measure took five days, and 4% of the buyers did not wait for it.
    expect(product!.demand).toBe(whole(20_000 * 0.96 * 1.2 * 0.52));
    const review = reviewOf(product!, game.designs[0]!);
    expect(review.weakest.line.place).toMatchObject({ bench: 'optics' });
    expect(review.weakest.cure!.gain).toBeGreaterThan(0.2);
    expect(review.bugs).toHaveLength(4);

    while (waitingFor(game.business)?.for === 'eyes' && !game.business.products[0]!.closed)
      game = untilStop({ ...game, business: seenNow(game.business) });
    const page = pageOf(game.business.products[0]!);
    // Less than the round one: the part made to measure was dear, and it made the phone late.
    expect(page.profit / 100).toBeGreaterThan(370_000);
    expect(page.profit / 100).toBeLessThan(430_000);
    expect(totalOf(game.business.products[0]!.sums)).toBe(page.profit);
  });

  it('says 6.6 to 7.6 in the lab, and rushing or testing again moves that', () => {
    const design = middle(2007);
    let game = startGame(design, ordinaryLuck(design, false));
    game = answered(untilStop(game), 'prototype', { prototype: 'pay' });
    game = untilStop(game);
    const outlook = outlookOf(benchOf(take(game, answerLab(benchOf(game), 'plan'))));
    expect(outlook.rating(240)).toEqual({ low: 6.6, middle: 7.1, high: 7.6 });
    expect(outlook.parts(240).reliability).toBe(1.2);
    const rushed = outlookOf(benchOf(take(game, answerLab(benchOf(game), 'rush'))));
    expect(rushed.parts(240).reliability).toBe(0.8);
    const again = untilStop(take(game, answerLab(benchOf(game), 'round')));
    expect(
      outlookOf(benchOf(take(again, answerLab(benchOf(again), 'plan')))).parts(240).reliability,
    ).toBe(1.6);
  });
});

it('a day passes only when nothing waits, and a price is only asked from the price stop on', () => {
  const design = middle(2007);
  let game = startGame(design);
  expect(setPrice(benchOf(game), 200)).toBeNull();
  game = untilStop(game);
  expect(advance(game.business, game.designs)).toEqual({ business: game.business, happenings: [] });
});

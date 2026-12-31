import { describe, expect, it } from 'vitest';
import { buyers } from '../design/buyers';
import { starters } from '../design/presets';
import { type Klass, template } from '../design/templates';
import type { BuyerId, PhoneDesign } from '../design/types';
import { figuresOf } from '../design/worked';
import { YEARS } from '../design/years';
import { develop, mayReorder, reorder } from './decide';
import { advance, waitingFor } from './advance';
import { levelIn, priceOf } from './level';
import { reachOf } from './market';
import { totalOf } from './money';
import { opened } from './open';
import { outlookOf } from './outlook';
import { orderAt, planOf, suitingOrder } from './plan';
import { answersFor, priceDial } from './price/answers';
import { fairFor, groupPrice } from './price/fair';
import { neighboursFor, rivalsOnSale } from './price/rivals';
import { eachOf, newTally, sellWeek, soldBy, wantedInAll } from './sale/week';
import { anyPhone, dice, middle, signed } from './testing/phones';
import { prototypeOf } from './work/prototype';
import { delayed } from './work/schedule';
import {
  answerOnce,
  benched,
  benchOf,
  playThrough,
  startGame,
  type Style,
  untilStop,
  seenNow,
} from './testing/play';

const SEEDS = [13, 7932, 15_851, 23_770, 31_689, 39_608, 47_527, 55_446];
const made = (year: number, klass: Klass, aim: BuyerId) =>
  signed({ ...template(year, klass), aim }, `${klass}-${year}`);
/** Profit of a launch in dollars of 2007, on average over ordinary luck. */
function average(design: PhoneDesign, style: Style = {}, seeds = SEEDS): number {
  const level = levelIn(design.year);
  const profits = seeds.map((seed) => {
    const [product] = playThrough(design, seed, style).business.products;
    return product ? totalOf(product.sums) / 100 / level : 0;
  });
  return profits.reduce((sum, n) => sum + n, 0) / seeds.length;
}

describe('fair prices', () => {
  it('are those of the worked launch for everyday buyers in 2007', () => {
    expect([2.2, 2.4, 2.6].map((fit) => groupPrice('everyday', 2007, fit))).toEqual([
      225, 240, 255,
    ]);
    expect([1.6, 3.2].map((fit) => groupPrice('everyday', 2007, fit))).toEqual([180, 300]);
    // Never below 60% of the low end, however badly it suits them.
    expect(groupPrice('everyday', 2007, 0)).toBe(108);
  });

  it('are 1.5 to 2.6 times what a phone costs, for a class that is aimed well', () => {
    const aims: Record<Klass, BuyerId> = { entry: 'students', middle: 'everyday', top: 'power' };
    for (const year of YEARS)
      for (const [klass, aim] of Object.entries(aims) as [Klass, BuyerId][]) {
        const design = made(year, klass, aim);
        const times = fairFor(design, aim).price / figuresOf(design).cost.total;
        expect(times, design.id).toBeGreaterThan(1.5);
        expect(times, design.id).toBeLessThan(2.6);
      }
  });

  it('do not follow what a phone costs: gold on it earns nothing', () => {
    const plain = made(2007, 'middle', 'business');
    const gilded = {
      ...plain,
      box: {
        ...plain.box,
        tray: 'velvet' as const,
        contents: [...plain.box.contents, 'memoryCard', 'caseLeather'],
      },
    };
    expect(figuresOf(gilded).cost.total).toBeGreaterThan(figuresOf(plain).cost.total + 8);
    expect(fairFor(gilded, 'business').price - fairFor(plain, 'business').price).toBeLessThan(12);
  });

  it('stand beside rivals that ask one price each, within 6% of what their own buyers find fair', () => {
    for (const year of YEARS) {
      const shop = rivalsOnSale({ year });
      expect(shop.length, `${year}`).toBeGreaterThanOrEqual(2);
      for (const { price, now } of shop) {
        expect(price % 5).toBe(0);
        const fair = fairFor(now, now.aim).price;
        expect(Math.abs(price - fair)).toBeLessThanOrEqual(fair * 0.06 + 2.5);
      }
      for (const { id } of buyers)
        expect(neighboursFor(id, { year }).map((n) => n.price)).toEqual(shop.map((s) => s.price));
    }
  });
});

describe('a first bet', () => {
  it('is comparable in any year: the order is large, and a sound phone earns', () => {
    for (const year of [2007, 2010, 2013, 2016, 2019, 2022, 2026]) {
      const design = made(year, 'middle', 'everyday');
      const game = playThrough(design, 13);
      const [product] = game.business.products;
      const start = priceOf('start', year);
      const bet = (product!.order.units * product!.unitCost) / start;
      expect(bet, `${year}`).toBeGreaterThan(0.45);
      expect(bet, `${year}`).toBeLessThan(0.9);
      const profit = average(design, {}, SEEDS.slice(0, 4));
      expect(profit, `${year}`).toBeGreaterThan(130_000);
      expect(profit, `${year}`).toBeLessThan(1_300_000);
      // The crowd that hears of a new brand is about as large, whenever it opens.
      const { total } = reachOf(opened(year, 1), 'everyday', year, 'none');
      expect(total).toBeGreaterThan(19_000);
      expect(total).toBeLessThan(24_000);
    }
  }, 60_000);

  it('money grows with the parts, and bills more slowly', () => {
    expect([levelIn(2007), priceOf('start', 2007), priceOf('pay', 2007)]).toEqual([
      1, 250_000_000, 3_000_000,
    ]);
    for (const year of YEARS) {
      expect(levelIn(year)).toBeGreaterThanOrEqual(1);
      // People and tools grow dearer than in 2007, and never as fast as the parts.
      const pay = priceOf('pay', year) / priceOf('start', year);
      expect(pay).toBeGreaterThan(0.007);
      expect(pay).toBeLessThan(0.0126);
    }
  });
});

describe('no trick wins', () => {
  const phone = made(2007, 'middle', 'everyday');
  const sound = average(phone);

  it('not a dear price, a cheap one, a tiny order or betting everything', () => {
    expect(sound).toBeGreaterThan(300_000);
    const tricks: Record<string, Style> = {
      dear: { price: 1.12 },
      dearer: { price: 1.5 },
      cheap: { price: 0.85 },
      tiny: { units: () => 1000 },
      half: { units: (middle) => middle / 2 },
      everything: { units: () => 1e9 },
      loud: { campaign: 'large' },
      silent: { campaign: 'none' },
      rushed: { rush: true },
    };
    for (const [name, style] of Object.entries(tricks))
      expect(average(phone, style), name).toBeLessThan(sound);
    expect(average(phone, { price: 1.5 })).toBeLessThan(60_000);
    expect(average(phone, { units: () => 1000 })).toBeLessThan(0);
    expect(average(phone, { units: () => 1e9 })).toBeLessThan(-300_000);
  }, 60_000);

  it('no way through the test lab wins everywhere', () => {
    const ways: Record<string, Style> = {
      rush: { rush: true },
      plan: {},
      twice: { rounds: 2 },
      thrice: { rounds: 3 },
    };
    const days: Record<string, number> = { rush: 50, plan: 60, twice: 68, thrice: 76 };
    const [byLaunch, byDay] = [new Set<string>(), new Set<string>()];
    for (const [year, klass, aim] of [
      [2007, 'middle', 'everyday'],
      [2012, 'middle', 'everyday'],
      [2017, 'entry', 'students'],
      [2017, 'top', 'power'],
    ] as const) {
      const design = made(year, klass, aim);
      const all = Object.entries(ways).map(([id, style]) => ({
        id,
        profit: average(design, style),
      }));
      const best = (of: (w: (typeof all)[number]) => number) =>
        all.reduce((a, b) => (of(b) > of(a) ? b : a)).id;
      byLaunch.add(best((w) => w.profit));
      byDay.add(best((w) => w.profit / days[w.id]!));
      // None of them is a disaster either.
      const profits = all.map((w) => w.profit);
      expect(Math.min(...profits), `${klass} ${year}`).toBeGreaterThan(0);
    }
    expect(byLaunch.size).toBeGreaterThan(1);
    // Where the bench is wanted for the next phone, a rush has its day.
    expect(byDay).toContain('rush');
  }, 60_000);

  it('each kind of answer to the prototype is the best one for some phones', () => {
    const roll = dice(77);
    const won = new Set<string>();
    for (let i = 0; i < 60 && won.size < 3; i++) {
      const design = anyPhone(roll);
      // One bill is shared by every phone that is sold, so money suits a company that sells many.
      const old = { ...opened(2007, 13), day: Math.round((design.year - 2007) * 365.25) + 9 };
      const company = i % 2 ? old : opened(design.year, 13);
      const job = benchOf(benched(company, design));
      const { ways } = prototypeOf(job);
      const worth = ways.map((way) => {
        const stops = delayed(job.project.stops, job.business.day, way.days);
        const then = { ...job, design: way.design, project: { ...job.project, stops } };
        const outlook = outlookOf(then);
        const { profit } = answersFor(then, outlook)(outlook.fair.price);
        const kind = way.id === 'pay' ? 'money' : way.days ? 'body' : 'parts';
        return { kind, profit: profit.middle - way.money };
      });
      if (worth.length) won.add(worth.reduce((a, b) => (b.profit > a.profit ? b : a)).kind);
    }
    expect([...won].sort()).toEqual(['body', 'money', 'parts']);
  }, 60_000);

  it('the cheapest phone and the dearest each have buyers, and neither beats all others', () => {
    const wins: Record<string, number> = {};
    for (const year of [2007, 2010, 2013, 2016, 2019, 2022, 2026]) {
      const three: [Klass, BuyerId][] = [
        ['entry', 'students'],
        ['middle', 'everyday'],
        ['top', 'power'],
      ];
      const all = three.map(([klass, aim]) => {
        const job = benchOf(startGame(made(year, klass, aim)));
        const outlook = outlookOf(job);
        return answersFor(job, outlook)(outlook.fair.price).profit.middle / levelIn(year);
      });
      const best = three[all.indexOf(Math.max(...all))]![0];
      wins[best] = (wins[best] ?? 0) + 1;
      // The best of them never earns ten times the worst.
      expect(Math.min(...all), `${year}`).toBeGreaterThan(Math.max(...all) / 10);
    }
    expect(Object.keys(wins).length).toBeGreaterThan(1);
    expect(Math.max(...Object.values(wins))).toBeLessThan(7);
  });

  it('a phone sells best to those it suits: a plain one is no bargain for an office', () => {
    const profitFor = (design: PhoneDesign, group: BuyerId) => {
      const job = benchOf(startGame(signed({ ...design, aim: group })));
      const outlook = outlookOf(job);
      return answersFor(job, outlook)(outlook.fair.price).profit.middle;
    };
    const entry = template(2007, 'entry');
    expect(profitFor(entry, 'business')).toBeLessThan(
      profitFor(template(2007, 'middle'), 'everyday') / 2,
    );
    for (const year of [2012, 2016, 2020, 2024])
      expect(profitFor(template(year, 'middle'), 'everyday')).toBeGreaterThan(
        profitFor(template(year, 'middle'), 'business'),
      );
  });

  it('the same phone again for the same buyers takes them from the one on sale', () => {
    const first = playUntilOnSale(phone, 0);
    const again = { ...phone, id: 'clone' };
    const business = develop(first.business, again)!.business;
    const clone = reachOf(business, 'everyday', 2007, 'none');
    expect(clone.own).toBeGreaterThan(1000);
    expect(reachOf(business, 'students', 2007, 'none').own).toBe(0);
    // Nor do fans buy again who have had their phone for two months.
    let later = first.business;
    for (let i = 0; i < 60; i++) later = advance(later, first.designs).business;
    expect(later.fans).toBeGreaterThan(500);
    expect(reachOf(later, 'students', 2007, 'none').fans).toBe(0);
    const { fans } = reachOf({ ...later, day: later.day + 182 }, 'students', 2007, 'none');
    // So much of a year after the launch, so many of them look for a phone, for two people each.
    const since = later.day + 182 - later.products[0]!.launched;
    expect(fans / (later.fans * 2)).toBeCloseTo(since / 270, 6);
  });

  it('a phone that is late finds its place on the shelf taken', () => {
    const job = benchOf(startGame(phone));
    const { stops } = job.project;
    const at = (days: number) => {
      const project = { ...job.project, stops: { ...stops, launch: stops.launch + days } };
      return outlookOf({ ...job, business: { ...job.business, project }, project }).reach('none');
    };
    // A few days cost little. After that somebody else fills the place.
    expect([at(0), at(5), at(8), at(-10)]).toEqual([20_000, 19_200, 18_000, 22_800]);
  });

  it('features that break come back: the sheet says how many, and the repairs agree', () => {
    const wear = (design: PhoneDesign) => outlookOf(benchOf(startGame(design))).wear;
    expect(wear(phone)).toBe(0);
    expect(wear(made(2007, 'top', 'power'))).toBeCloseTo(0.012, 4);
    expect(wear(made(2007, 'entry', 'students'))).toBeCloseTo(-0.01, 4);
    const deal = { price: 240, unitCost: 120_00, score: 7, reliability: 1.2, demand: 10_000 };
    const mended = (more: number) =>
      sellWeek({ ...deal, wear: more }, newTally(9000)).tally.repaired;
    expect(mended(0.02)).toBeGreaterThan(mended(0) * 1.2);
    expect(mended(-0.05)).toBeGreaterThan(0);
  });

  it('a small first order with a second one is about as good as one bold one, and safer', () => {
    const careful = SEEDS.map((seed) => {
      let { business, designs } = playUntilOnSale(phone, 0, seed, (middle) => middle * 0.5);
      let placed = false;
      while (business.products[0]!.closed === null) {
        const [product] = business.products;
        if (!placed && product!.tally.weeks.length === 1 && !mayReorder(product!, business.day)) {
          const left = wantedInAll(product!) * 0.62 - product!.tally.stock * 0.4;
          business = reorder(business, phone.id, Math.max(2000, Math.round(left * 0.8)))!.business;
          placed = true;
        }
        business = waitingFor(business) ? seenNow(business) : advance(business, designs).business;
      }
      return totalOf(business.products[0]!.sums) / 100;
    });
    const mean = careful.reduce((a, b) => a + b, 0) / careful.length;
    expect(mean).toBeGreaterThan(sound * 0.75);
    expect(mean).toBeLessThan(sound * 1.15);
  }, 60_000);

  it('good play earns and poor play loses, with the finished designs too', () => {
    const lantern = signed(starters.find((d) => d.name === 'Lantern')!);
    expect(average(lantern, { rounds: 2, ask: true })).toBeGreaterThan(sound * 1.5);
    const wrong = signed({ ...template(2007, 'top'), aim: 'students' as const }, 'wrong');
    expect(average(wrong)).toBeLessThan(-50_000);
  }, 60_000);
});

function playUntilOnSale(
  design: PhoneDesign,
  days: number,
  seed = 13,
  units: (middle: number) => number = (middle) => middle,
) {
  let played = startGame(design, seed);
  const style = { units };
  for (let i = 0; i < 12 && !played.business.products.length; i++)
    played = answerOnce(untilStop(played), style);
  let { business } = played;
  business = seenNow(business);
  for (let i = 0; i < days; i++) business = advance(business, played.designs).business;
  return { business, designs: played.designs };
}

describe('quick enough for a thumb', () => {
  /** The middle of many tries, because the machine that runs this has other things to do. */
  const middleOf = (times: number[]) => times.sort((a, b) => a - b)[Math.floor(times.length / 2)]!;
  const timed = (run: (i: number) => void, tries = 120) =>
    middleOf(
      Array.from({ length: tries }, (_, i) => {
        const start = performance.now();
        run(i);
        return performance.now() - start;
      }),
    );

  it('one step of the price dial, of the order dial and of the calendar', () => {
    const roll = dice(3);
    const job = benchOf(startGame(anyPhone(roll, 2020)));
    const outlook = outlookOf(job);
    const answer = answersFor(job, outlook);
    const { min } = priceDial(outlook.fair.price);
    expect(timed((i) => void answer(min + i))).toBeLessThan(2);
    const plan = planOf(job);
    expect(timed((i) => void orderAt(plan, 5000 + i * 100, 'medium'))).toBeLessThan(2);
    const onSale = playUntilOnSale(middle(2007), 3);
    let { business } = onSale;
    expect(
      timed(() => {
        business = waitingFor(business)
          ? seenNow(business)
          : advance(business, onSale.designs).business;
      }),
    ).toBeLessThan(2);
  });

  it('the order that suits the middle is near the best there is', () => {
    const job = benchOf(startGame(middle(2007)));
    const plan = planOf(job);
    const units = suitingOrder(plan, 'medium');
    const at = (n: number) => orderAt(plan, n, 'medium').ends.middle.profit;
    expect(at(units)).toBeGreaterThan(at(units * 0.8));
    expect(at(units)).toBeGreaterThan(at(units * 1.2));
    const { ends } = orderAt(plan, units, 'medium');
    expect(ends.low.left).toBeGreaterThan(0);
    expect(ends.high.missed).toBeGreaterThan(0);
    expect(soldBy({ weeks: [1, 2] } as never)).toBe(3);
    expect(eachOf({ price: 240, unitCost: 12_013 })).toMatchObject({
      received: 19_200,
      cleared: 4_805,
    });
  });
});

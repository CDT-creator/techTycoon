import { describe, expect, it } from 'vitest';
import { template } from '../../../design/templates';
import type { Claim, PhoneDesign } from '../../../design/types';
import { advance, waitingFor } from '../../advance';
import { yearToday } from '../../calendar';
import { levelIn } from '../../level';
import { totalOf } from '../../money';
import { opened } from '../../open';
import { packed } from '../../pack';
import { planOf } from '../../plan';
import { repairBusiness } from '../../repair';
import { reviewOf } from '../../review';
import { soldBy } from '../../sale/week';
import { anyPhone, dice, middle, pick, signed } from '../../testing/phones';
import {
  answered,
  benched,
  benchOf,
  type Game,
  startGame,
  untilStop,
  seenNow,
} from '../../testing/play';
import type { Business, Product } from '../../types';
import type { Reply } from '../types';
import { withShown } from '../rig';
import {
  CLAIM_KINDS,
  claimCards,
  claimDial,
  claimLine,
  claimsOf,
  doubtSheet,
  gainOf,
  kinds,
  mayClaim,
  MOST_CLAIMS,
  replyTo,
} from '.';
import { claimResult, repeatOf } from './result';

type Lines = (design: PhoneDesign, seed: number) => Claim[];
const truthOf = (kind: Claim['kind'], design: PhoneDesign, seed: number) =>
  kinds[kind].truth(design, seed);
const honest: Lines = (d, seed) => [
  { kind: 'fall', value: truthOf('fall', d, seed) },
  { kind: 'hours', value: Math.floor(truthOf('hours', d, seed) * 2) / 2 },
];
const stretched =
  (by: number): Lines =>
  (d, seed) => [
    { kind: 'fall', value: Number((truthOf('fall', d, seed) * by).toFixed(1)) },
    honest(d, seed)[1]!,
  ];
const withLines = (design: PhoneDesign, claims: Claim[]): PhoneDesign => ({
  ...design,
  box: { ...design.box, claims },
});

/** Plays a phone to the end of its sale, and gives the same answer to whoever doubts it. */
function sell(design: PhoneDesign, company: Business, reply: Reply = 'own'): Game {
  let game = benched(company, design);
  for (let i = 0; i < 60; i++) {
    game = untilStop(game);
    const waiting = waitingFor(game.business)!;
    if (waiting.for === 'answer') {
      game = answered(game, waiting.stop, {});
      continue;
    }
    if (waiting.for === 'money') return game;
    const { kind } = waiting.showing;
    let { business } = game;
    if (kind === 'claim')
      business = (replyTo(business, game.designs[0]!, reply) ??
        replyTo(business, game.designs[0]!, 'silent'))!.business;
    game = { ...game, business: seenNow(business) };
    if (kind === 'closed') return game;
  }
  throw new Error('It never ends');
}
const lastOf = ({ business }: Pick<Game, 'business'>): Product => business.products.at(-1)!;
const SEEDS = Array.from({ length: 16 }, (_, i) => (i + 1) * 7919);

/** What launches bring on average, in dollars of the year in which it began. */
function earned(lines: Lines, reply: Reply, launches: number, year = 2018): number {
  const all = SEEDS.map((seed) => {
    let business = opened(year, seed);
    for (let i = 0; i < launches; i++) {
      const plain = signed(
        { ...template(yearToday(business), 'middle'), aim: 'everyday' },
        `phone-${i}`,
      );
      business = sell(withLines(plain, lines(plain, seed)), business, reply).business;
    }
    return business.products.reduce((sum, p) => sum + totalOf(p.sums), 0) / 100 / levelIn(year);
  });
  return all.reduce((sum, n) => sum + n, 0) / all.length;
}

describe('a line on the box', () => {
  it('changes nothing where there is none', () => {
    const phone = middle();
    const with0 = withLines(phone, []);
    const [a, b] = [phone, with0].map((d) => lastOf(sell(d, opened(2007, 5))));
    expect(b).toEqual(a);
    expect(a).not.toHaveProperty('claims');
  });

  it('brings more people the bolder it is, and those who care most of all', () => {
    const phone = middle(2018);
    const gain = (value: number, group = phone.aim) =>
      gainOf(withLines(phone, [{ kind: 'fall', value }]), group);
    expect(gain(1)).toBe(0);
    expect(gain(1.5)).toBeGreaterThan(gain(1.3));
    expect(gain(2.5)).toBeGreaterThan(0.12);
    expect(gain(2.5, 'power')).toBeLessThan(gain(2.5, 'everyday') / 2);
    // A third line is hardly read.
    const all = [
      { kind: 'fall', value: 2.5 },
      { kind: 'hours', value: 30 },
      { kind: 'water', value: 90 },
    ] as Claim[];
    expect(gainOf(withLines(phone, all), 'everyday')).toBeLessThan(0.3);
  });

  it('calls a screen the brightest only when it outshines every other in the shops', () => {
    const shops = { year: 2009, day: '06-01' } as const;
    expect(claimLine({ kind: 'nits', value: 200 }, shops)).toContain('200');
    expect(claimLine({ kind: 'nits', value: 5000 }, shops)).toBe('The brightest screen of 2009');
  });

  it('widens the forecast downwards while nobody has tried it, and never otherwise', () => {
    const atPlan = (value: number) => {
      const phone = withLines(middle(2018), [{ kind: 'fall', value }]);
      let game = untilStop(startGame(phone, 9));
      while (benchOf(game).project.waits !== 'plan')
        game = untilStop(answered(game, benchOf(game).project.waits!, {}));
      const { outlook, price } = planOf(benchOf(game));
      return outlook.phones(price, 'medium');
    };
    const truth = truthOf('fall', middle(2018), 9);
    const [proved, untrue] = [atPlan(truth), atPlan(truth + 0.2)];
    expect(untrue.middle).toBeGreaterThan(proved.middle);
    expect(untrue.low).toBeLessThan(proved.low / 2);
  });

  it('ends inside the forecast, whatever is found out, if the maker does not insist', () => {
    for (const reply of ['own', 'silent'] as const)
      for (const seed of SEEDS) {
        const plain = middle(2018);
        const product = lastOf(
          sell(withLines(plain, stretched(1.9)(plain, seed)), opened(2018, seed), reply),
        );
        const wanted = soldBy(product.tally) + product.tally.missed;
        expect(wanted).toBeGreaterThanOrEqual(product.order.phones.low);
        expect(wanted).toBeLessThanOrEqual(product.order.phones.high);
      }
  });
});

describe('what has been seen', () => {
  it('is worth nothing once the factory has changed the phone', () => {
    const phone = withLines(middle(2018), [{ kind: 'water', value: 30 }]);
    let game = untilStop(startGame(phone, 4));
    while (benchOf(game).project.waits !== 'sample')
      game = untilStop(answered(game, benchOf(game).project.waits!, {}));
    const project = {
      ...withShown(benchOf(game).project, 'water', 30, true),
      fault: { id: 'leak', answer: 'open' as const },
    };
    game = { ...game, business: { ...game.business, project } };
    const lineOf = () => claimCards(game.designs[0]!, game.business)[0]!.proof;
    expect(lineOf()).toBe('proved');
    game = answered(game, 'sample', { fault: 'change' });
    expect(game.designs[0]!.inside.water).toBe('splash');
    expect(lineOf()).toBe('guess');
  });

  it('stays printed as it was once the phone is in the shops', () => {
    const plain = middle(2018);
    const seed = 7919;
    const { business, designs } = sell(withLines(plain, honest(plain, seed)), opened(2018, seed));
    expect(claimCards(designs[0]!, business).map((c) => c.proof)).toEqual(['proved', 'proved']);
  });
});

describe('honesty', () => {
  it('is the better business in the long run, and a small lie a temptation', () => {
    const [none, truth, small, bold] = [() => [], honest, stretched(1.12), stretched(1.8)].map(
      (lines) => ({ once: earned(lines, 'own', 1), often: earned(lines, 'own', 3) }),
    ) as [Earned, Earned, Earned, Earned];
    // Once, a little more than the truth is worth about as much as the truth, and more than nothing.
    expect(small.once).toBeGreaterThan(none.once * 1.02);
    expect(small.once).toBeGreaterThan(truth.once * 0.97);
    expect(truth.often).toBeGreaterThan(small.often * 1.02);
    expect(truth.often).toBeGreaterThan(none.often);
    // A bold one does not even pay once.
    expect(bold.once).toBeLessThan(none.once * 0.85);
    expect(bold.often).toBeLessThan(truth.often * 0.75);
  }, 40_000);

  it('makes insisting a disaster when the box is wrong, and a triumph when it is right', () => {
    const wrong = SEEDS.map((seed) => {
      const plain = middle(2018);
      return sell(withLines(plain, stretched(1.8)(plain, seed)), opened(2018, seed), 'insist');
    });
    for (const { business } of wrong) {
      const [product] = business.products;
      expect(product!.hurt!.keep).toBeLessThan(0.6);
      expect(business.mistrust!.launches).toBe(2);
    }
    // The same phone, doubted although it does what the box says.
    const seed = 3;
    const phone = withLines(middle(2018), [{ kind: 'water', value: 30 }]);
    const sold = sell(phone, opened(2018, seed));
    const claims = { ...lastOf(sold).claims!, doubted: { kind: 'water', week: 2, reply: null } };
    const weeks = lastOf(sold).tally.weeks.slice(0, 2);
    const doubted = {
      ...lastOf(sold),
      claims,
      closed: null,
      tally: { ...lastOf(sold).tally, weeks, stock: 9000 },
    } as Product;
    const business = { ...sold.business, products: [doubted] };
    const { right, business: after } = replyTo(business, phone, 'insist')!;
    expect(right).toBe(true);
    expect(after.mistrust).toBeUndefined();
    expect(after.products[0]!.hurt).toMatchObject({ keep: 1, back: 0 });
  });

  it('shows the answers before one is given, and never which of the two will be right', () => {
    const plain = middle(2018);
    const seed = 7919;
    let game = benched(opened(2018, seed), withLines(plain, [{ kind: 'fall', value: 2.6 }]));
    for (let i = 0; i < 400 && game.business.showing[0]?.kind !== 'claim'; i++) {
      const waiting = waitingFor(game.business);
      if (waiting?.for === 'answer') game = answered(game, waiting.stop, {});
      else if (waiting) game = { ...game, business: seenNow(game.business) };
      else game = { ...game, business: advance(game.business, game.designs).business };
    }
    const sheet = doubtSheet(game.business, game.designs[0]!)!;
    expect(sheet.says).toBeLessThan(2.6);
    const [own, silent, insist] = sheet.answers;
    expect(own!.money).toBeGreaterThan(0);
    expect(silent!.money).toBe(0);
    expect(insist!.profit).toBeGreaterThan(silent!.profit);
    expect(insist!.wrong!.profit).toBeLessThan(silent!.profit);
    for (const { profit } of sheet.answers) expect(profit).toBeLessThanOrEqual(sheet.before.profit);
    // What the card says is what happens.
    const { business } = replyTo(game.business, game.designs[0]!, 'silent')!;
    let end = { ...game, business: seenNow(business) };
    while (lastOf(end).closed === null) {
      const waits = waitingFor(end.business);
      end = {
        ...end,
        business: waits ? seenNow(end.business) : advance(end.business, end.designs).business,
      };
    }
    expect(totalOf(lastOf(end).sums)).toBe(silent!.profit);
    const result = claimResult(lastOf(end), game.designs[0]!, seed)!;
    expect(result.phones).toBeGreaterThan(0);
    expect(result.doubted!.cost).toBeGreaterThan(result.gained);
  });
});

describe('any phone with any box and any answer', () => {
  it('keeps the books straight, and never sells a phone that was not made', () => {
    const roll = dice(77);
    let doubts = 0;
    for (let i = 0; i < 24; i++) {
      const phone = anyPhone(roll);
      const claims = CLAIM_KINDS.filter((kind) => mayClaim(kind, phone) && roll() < 0.6)
        .slice(0, MOST_CLAIMS)
        .map((kind): Claim => {
          const { min, max, step } = claimDial(kind, phone.year);
          return {
            kind,
            value: Number((min + Math.round((roll() * (max - min)) / step) * step).toFixed(1)),
          };
        });
      const reply = pick(['own', 'silent', 'insist'] as const, roll);
      const { business } = sell(withLines(phone, claims), opened(phone.year, i + 1), reply);
      const { money, products, fans } = business;
      expect(money.periods.reduce((sum, p) => sum + totalOf(p.sums), 0)).toBe(money.cash);
      expect(fans).toBeGreaterThanOrEqual(0);
      const [product] = products;
      if (!product) continue;
      expect(soldBy(product.tally) + product.cleared).toBe(product.made);
      for (const n of product.tally.weeks) expect(Number.isInteger(n) && n >= 0).toBe(true);
      if (product.claims?.doubted) doubts++;
    }
    expect(doubts).toBeGreaterThan(3);
  }, 20_000);
});

describe('the reviewers and the next phone', () => {
  it('try the boldest line on some launch days, and say what they saw', () => {
    const plain = middle(2018);
    const seenOf = SEEDS.map((seed) => {
      const design = withLines(plain, honest(plain, seed));
      return repeatOf(lastOf(sell(design, opened(2018, seed))), design, seed);
    });
    const tried = seenOf.filter((r) => r !== null);
    expect(tried.length).toBeGreaterThan(4);
    expect(tried.length).toBeLessThan(SEEDS.length);
    for (const r of tried) expect(r).toMatchObject({ held: true, proof: 'proved', says: r.figure });
  });

  it('look twice for two launches after a lie that was kept quiet', () => {
    const seed = 7919;
    const plain = middle(2018);
    let business = sell(
      withLines(plain, stretched(1.8)(plain, seed)),
      opened(2018, seed),
      'silent',
    ).business;
    expect(business.mistrust).toEqual({ launches: 2, weight: 1 });
    const points: number[] = [];
    for (let i = 0; i < 3; i++) {
      const next = signed({ ...template(yearToday(business), 'middle'), aim: 'everyday' }, `n${i}`);
      const game = sell(next, business);
      business = game.business;
      const { lines } = reviewOf(lastOf(game), game.designs[0]!).parts.reliability;
      points.push(lines.find((l) => l.text.includes('looked twice'))?.effect ?? 0);
    }
    expect(points).toEqual([-0.1, -0.1, 0]);
    expect(business.mistrust).toBeUndefined();
  }, 20_000);

  it('are all still there after a save', () => {
    const seed = 7919;
    const plain = middle(2018);
    const design = withLines(plain, stretched(1.8)(plain, seed));
    const { business, designs } = sell(design, opened(2018, seed), 'silent');
    const back = repairBusiness(JSON.parse(JSON.stringify(packed(business))), designs)!;
    expect(back.mistrust).toEqual(business.mistrust);
    expect(back.products[0]!.claims).toEqual(business.products[0]!.claims);
    expect(back.products[0]!.hurt).toEqual(business.products[0]!.hurt);
    expect(totalOf(back.products[0]!.sums)).toBe(totalOf(business.products[0]!.sums));
    expect(claimsOf(design)).toHaveLength(2);
  });
});
interface Earned {
  once: number;
  often: number;
}

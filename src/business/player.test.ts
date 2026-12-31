import { describe, expect, it } from 'vitest';
import { newPhone } from '../design/defaults';
import { template } from '../design/templates';
import type { BuyerId, PhoneDesign } from '../design/types';
import { FIRST_YEAR } from '../design/years';
import { advance, isStuck, waitingFor } from './advance';
import { shelvesToday, today, yearToday } from './calendar';
import * as decide from './decide';
import { book, creditOf, totalOf } from './money';
import { opened } from './open';
import { packed } from './pack';
import { campaigns, largestOrder, planOf, suitingOrder } from './plan';
import { repairBusiness } from './repair';
import { pageOf, prospectOf } from './sale/page';
import { soldBy, wantedInAll } from './sale/week';
import { freedomOf, mayDevelop, standingOf } from './standing';
import { anyPhone, dice, pick, signed } from './testing/phones';
import { playThrough, seenNow } from './testing/play';
import type { Business, Product } from './types';

interface Company {
  business: Business;
  designs: PhoneDesign[];
}
type Roll = () => number;
const COMPANIES = 12;
const TURNS = 800;
const GROUPS: BuyerId[] = ['students', 'everyday', 'creators', 'power', 'business'];

/** Somebody who presses whatever there is to press, whether it is allowed or not. */
function press(company: Company, roll: Roll): Company {
  const { business, designs } = company;
  const job = decide.jobOf(business, designs);
  const product = business.products.length ? pick(business.products, roll) : null;
  const tries: (() => decide.Decided | null)[] = [
    () => {
      const design = anyPhone(roll, yearToday(business), 3);
      return (
        decide.develop(business, design) && {
          business: decide.develop(business, design)!.business,
          design,
        }
      );
    },
    () => (roll() < 0.1 ? decide.shelve(business) : null),
    () => job && decide.answerPrototype(job, pick(['ok', 'first', 'second', 'pay'] as const, roll)),
    () => job && decide.answerLab(job, pick(['rush', 'plan', 'round'] as const, roll)),
    () => job && decide.answerSample(job, pick(['ok', 'fix', 'ship', 'change'] as const, roll)),
    () => job && decide.aimAt(job, pick(GROUPS, roll)),
    () => job && decide.setPrice(job, roll() * 1500),
    () => job && decide.askMarket(job),
    () => job && decide.settlePrice(job),
    () => {
      if (job?.project.waits !== 'plan') return null;
      const campaign = pick(campaigns, roll);
      const plan = planOf(job);
      const units = Math.round(suitingOrder(plan, campaign) * (0.2 + roll() * 1.4));
      return decide.order(job, Math.min(largestOrder(plan, campaign), units), campaign);
    },
    () => product && decide.reorder(business, product.design, Math.round(roll() * 9000)),
    () => (product && roll() < 0.05 ? decide.clear(business, product.design) : null),
  ];
  const decided = pick(tries, roll)();
  if (!decided) return company;
  const { design } = decided;
  const known = designs.some((d) => d.id === design?.id);
  return {
    business: decided.business,
    designs: !design
      ? designs
      : known
        ? designs.map((d) => (d.id === design.id ? design : d))
        : [...designs, design],
  };
}

function check({ business, designs }: Company) {
  const { money, products, project, day } = business;
  // The labels add up to the cash, from the first day to this one.
  const booked = money.periods.reduce((sum, p) => sum + totalOf(p.sums), 0);
  expect(booked).toBe(money.cash);
  expect(Number.isInteger(money.cash)).toBe(true);
  expect(money.latest.length).toBeLessThanOrEqual(30);
  expect(business.fans).toBeGreaterThanOrEqual(0);
  for (const product of products) {
    const { tally, made, cleared, closed } = product;
    expect(made).toBe(soldBy(tally) + tally.stock + cleared);
    expect(tally.stock).toBeGreaterThanOrEqual(0);
    expect(tally.weeks.every((n) => Number.isInteger(n) && n >= 0)).toBe(true);
    expect(pageOf(product).profit).toBe(totalOf(product.sums));
    expect(pageOf(product).lines.reduce((sum, l) => sum + l.amount, 0)).toBe(totalOf(product.sums));
    if (closed !== null) expect(tally.stock + (product.coming ? 1 : 0)).toBe(0);
    expect(designs.some((d) => d.id === product.design)).toBe(true);
    // What the reviewers and the buyers said lies in what was foretold.
    const { score, order } = product;
    const { hurt: _hurt, ...calm } = product;
    const wanted = wantedInAll(calm);
    expect(score).toBeGreaterThanOrEqual(order.score.low - 1e-9);
    expect(score).toBeLessThanOrEqual(order.score.high + 1e-9);
    expect(wanted).toBeLessThanOrEqual(order.phones.high);
    expect(wanted).toBeGreaterThanOrEqual(order.phones.low);
  }
  if (project) {
    const { stops, waits, order } = project;
    expect(day).toBeLessThan(stops.launch);
    expect(waits === null || !order).toBe(true);
    expect(designs.filter((d) => standingOf(d, business) === 'developing')).toHaveLength(1);
  }
}

/** Every line of a phone's page is a line of the company's money too. */
function sameMoney(business: Business) {
  const own = (kind: keyof Product['sums']) =>
    business.products.reduce((sum, p) => sum + (p.sums[kind] ?? 0), 0);
  const all = (kind: keyof Product['sums']) =>
    business.money.periods.reduce((sum, p) => sum + (p.sums[kind] ?? 0), 0);
  for (const kind of ['sales', 'clearance', 'production', 'storage', 'repairs', 'returns'] as const)
    expect(own(kind) - all(kind)).toBe(0);
}

describe('any order of decisions', () => {
  it('leaves a company that makes sense, however it is played', () => {
    let launches = 0;
    let stuck = 0;
    for (let seed = 1; seed <= COMPANIES; seed++) {
      const roll = dice(seed * 7919);
      let company: Company = {
        business: opened(FIRST_YEAR + Math.floor(roll() * 20), seed),
        designs: [],
      };
      for (let turn = 0; turn < TURNS; turn++) {
        const before = company.business;
        const waiting = waitingFor(company.business);
        // A question is pressed at until something gives.
        if (roll() < (waiting?.for === 'answer' ? 0.95 : 0.2)) company = press(company, roll);
        else {
          const { business } = advance(company.business, company.designs);
          if (waiting) expect(business).toBe(company.business);
          else expect(business.day).toBe(before.day + 1);
          company = {
            ...company,
            business: waiting?.for === 'eyes' ? seenNow(business) : business,
          };
        }
        if (company.business !== before) check(company);
        // What a player buys never takes more than the bank gives. Pay and repairs may.
        const { cash } = company.business.money;
        if (company.business.day === before.day && cash < before.money.cash)
          expect(cash).toBeGreaterThanOrEqual(-creditOf(yearToday(before)));
        if (isStuck(company.business)) stuck++;
      }
      sameMoneyWhenDone(company);
      launches += company.business.products.length;
    }
    expect(launches).toBeGreaterThan(COMPANIES);
    expect(stuck).toBeLessThan(COMPANIES * TURNS * 0.5);
  }, 60_000);
});
function sameMoneyWhenDone({ business }: Company) {
  if (!business.project) sameMoney(business);
}

describe('a company up to 2031', () => {
  // This is about the record and not about the money, so the maker has a rich aunt.
  const poor = opened(FIRST_YEAR, 9);
  const aunt = { opening: 100_000_000_00 };
  let company: Company = { business: { ...poor, money: book(poor, aunt) }, designs: [] };
  const AISLES = [
    ['middle', 'everyday'],
    ['top', 'power'],
    ['middle', 'business'],
  ] as const;
  /** A steady maker: one sound phone after another, each for other people, ordered to the middle of the forecast. */
  function steady(): void {
    const { business, designs } = company;
    const waiting = waitingFor(business);
    const put = (decided: decide.Decided | null) => {
      if (!decided) throw new Error(`Nothing to do on day ${business.day}`);
      const { design } = decided;
      company = {
        business: decided.business,
        designs: design ? designs.map((d) => (d.id === design.id ? design : d)) : designs,
      };
    };
    if (waiting?.for === 'eyes') {
      company = { ...company, business: seenNow(business) };
      return;
    }
    const job = decide.jobOf(business, designs);
    if (waiting?.for === 'answer' && job) {
      const { stop } = waiting;
      if (stop === 'prototype')
        put(decide.answerPrototype(job, 'ok') ?? decide.answerPrototype(job, 'second'));
      if (stop === 'lab') put(decide.answerLab(job, 'plan'));
      if (stop === 'sample')
        put(
          decide.answerSample(job, 'ok') ??
            decide.answerSample(job, 'fix') ??
            decide.answerSample(job, 'ship'),
        );
      if (stop === 'price') put(decide.settlePrice(job));
      if (stop === 'plan') {
        const plan = planOf(job);
        const units = Math.min(largestOrder(plan, 'small'), suitingOrder(plan, 'small'));
        put(units >= 1000 ? decide.order(job, units, 'small') : decide.shelve(business));
      }
      return;
    }
    if (!business.project && business.products.every((p) => p.closed !== null)) {
      const { year, day } = shelvesToday(business);
      const [klass, aim] = AISLES[business.products.length % AISLES.length]!;
      const design = signed({ ...template(year, klass, day), aim }, `made-${business.day}`);
      if (mayDevelop(design, business).ok) {
        const begun = decide.develop(business, design)!;
        company = { business: begun.business, designs: [...designs, design] };
        return;
      }
    }
    company = { ...company, business: advance(business, company.designs).business };
  }

  it('goes on past the last year of the catalogue, and its record stays small', () => {
    for (let turn = 0; turn < 40_000 && today(company.business).year < 2031; turn++) {
      const { year } = today(company.business);
      steady();
      if (today(company.business).year !== year || !turn) {
        check(company);
      }
    }
    expect(today(company.business).year).toBe(2031);
    expect(yearToday(company.business)).toBe(2026);
    expect(company.business.products.length).toBeGreaterThan(20);
    const { products } = company.business;
    expect(products.some((p) => p.closed === null)).toBe(true);
    const letters = JSON.stringify(packed(company.business)).length;
    const each = (JSON.stringify(packed(company.business).products).length - 2) / products.length;
    expect(each).toBeLessThan(520);
    expect(letters, `${products.length} products`).toBeLessThan(50_000);
    // Without its products the record does not grow at all.
    const bare = JSON.stringify({ ...company.business, products: [] }).length;
    expect(bare).toBeLessThan(9_000);
  }, 60_000);

  it('is the same company after it was saved and read again', () => {
    const { business, designs } = company;
    // Finished phones are written as rows. An older save has them in full, and both read the same.
    for (const saved of [packed(business), business])
      expect(repairBusiness(JSON.parse(JSON.stringify(saved)), designs)).toEqual(business);
    for (const product of business.products)
      expect(
        freedomOf(
          designs.find((d) => d.id === product.design)!,
          business,
        ),
      ).toBe('none');
  });
});

describe('a save that was damaged', () => {
  const roll = dice(8);
  const design = anyPhone(roll, 2010, 0);
  const business = decide.develop(opened(2010, 3), design)!.business;
  let half = business;
  while (!waitingFor(half)) half = advance(half, [design]).business;

  it('is no company at all without a calendar', () => {
    for (const raw of [undefined, null, 7, 'x', [], {}, { opened: 2007 }, { day: 3 }])
      expect(repairBusiness(raw, [])).toBeUndefined();
  });

  it('is mended wherever a value makes no sense', () => {
    const odd = [null, 'x', -5, 1e30, NaN, [], {}, true];
    for (const base of [half, business]) {
      for (const key of Object.keys(base) as (keyof Business)[]) {
        for (const value of odd) {
          if ((key === 'opened' || key === 'day') && typeof value !== 'number') continue;
          const read = repairBusiness({ ...structuredClone(base), [key]: value }, [design]);
          if (!read) continue;
          expect(read.money.periods.reduce((sum, p) => sum + totalOf(p.sums), 0)).toBe(
            read.money.cash,
          );
          const next = advance(read, [design]).business;
          expect(next.day - read.day).toBeLessThanOrEqual(1);
          for (const p of read.products) prospectOf(p);
        }
      }
      const project = { ...base.project! };
      for (const key of Object.keys(project) as (keyof typeof project)[])
        for (const value of odd) {
          const read = repairBusiness(
            { ...structuredClone(base), project: { ...project, [key]: value } },
            [design],
          )!;
          const job = decide.jobOf(read, [design]);
          if (!job) continue;
          let company = read;
          for (let i = 0; i < 90 && !waitingFor(company); i++)
            company = advance(company, [design]).business;
          expect(waitingFor(company)).not.toBeNull();
        }
    }
  });

  it('is mended in a row as well as in full', () => {
    const { business: done, designs } = playThrough(design, 5);
    const [row] = packed(done).products as unknown[][];
    expect(Array.isArray(row)).toBe(true);
    for (let i = 0; i < row!.length; i++)
      for (const value of [null, 'x', -5, [], {}]) {
        const odd = row!.with(i, value);
        const read = repairBusiness({ ...packed(done), products: [odd] }, designs)!;
        for (const p of read.products) {
          expect(p.made).toBe(soldBy(p.tally) + p.tally.stock + p.cleared);
          expect(Number.isFinite(pageOf(p).profit)).toBe(true);
          prospectOf(p);
        }
      }
  });

  it('forgets a phone that is no longer there, and keeps the money', () => {
    const read = repairBusiness(structuredClone(half), [newPhone({ id: 'other' })])!;
    expect(read.project).toBeNull();
    expect(read.money.cash).toBe(half.money.cash);
    expect(waitingFor(read)).toBeNull();
  });
});

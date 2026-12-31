import { describe, expect, it } from 'vitest';
import { template } from '../design/templates';
import { figuresOf, stopsOf } from '../design/worked';
import { progressOf, pulseOf } from './agenda';
import { advance, isStuck, waitingFor } from './advance';
import { dateOn, dateText, isMonthEnd, within, yearToday } from './calendar';
import { clear, develop, mayReorder, order, reorder, shelve } from './decide';
import { priceOf } from './level';
import { luck, shuffled } from './luck';
import { book, creditOf, owed, spendable, totalOf } from './money';
import { opened } from './open';
import { newsOf } from './news';
import { orderAt, planOf } from './plan';
import { whole } from './rounding';
import { reviewOf } from './review';
import { campaignResult, pageOf, prospectOf } from './sale/page';
import { eachOf } from './sale/week';
import { freedomOf, mayDevelop, mayScrap, modernised, standingOf, whyFrozen } from './standing';
import { middle, signed, seedWhere } from './testing/phones';
import {
  answerOnce,
  benchOf,
  playThrough,
  startGame,
  take,
  untilStop,
  seenNow,
} from './testing/play';
import type { Business } from './types';
import { troubleOf } from './work/troubles';

describe('the calendar', () => {
  it('is the real one, leap years included', () => {
    expect(dateOn(2007, 0)).toEqual({ year: 2007, month: 1, day: 1, weekday: 'Monday' });
    expect(dateText(dateOn(2007, 91))).toBe('2 April 2007');
    expect(dateOn(2008, 59)).toMatchObject({ month: 2, day: 29 });
    expect(dateOn(2007, 365)).toMatchObject({ year: 2008, month: 1, day: 1 });
    expect(
      Array.from({ length: 366 }, (_, day) => day).filter((d) => isMonthEnd(2008, d)),
    ).toHaveLength(12);
  });

  it('works with the parts of the last year when it runs past the catalogue', () => {
    expect(yearToday({ opened: 2026, day: 0 })).toBe(2026);
    expect(yearToday({ opened: 2026, day: 2000 })).toBe(2026);
    expect([within(0), within(1), within(9), within(42)]).toEqual([
      'today',
      'tomorrow',
      'in 9 days',
      'in 6 weeks',
    ]);
  });
});

describe('luck', () => {
  it('is even, and the same for the same question', () => {
    const rolls = Array.from({ length: 4000 }, (_, i) => luck(i, 'a phone', 'a question'));
    expect(rolls.reduce((a, b) => a + b, 0) / 4000).toBeCloseTo(0.5, 1);
    for (let tenth = 0; tenth < 10; tenth++) {
      const share = rolls.filter((r) => Math.floor(r * 10) === tenth).length / 4000;
      expect(share).toBeGreaterThan(0.08);
      expect(share).toBeLessThan(0.12);
    }
    expect(luck(1, 'a')).toBe(luck(1, 'a'));
    expect(luck(1, 'a')).not.toBe(luck(1, 'b'));
    // Questions one letter apart have nothing to do with each other.
    expect(Math.abs(luck(1, 'bug', 1) - luck(1, 'bug', 2))).toBeGreaterThan(0.001);
    expect(shuffled([1, 2, 3], (n) => luck(4, n)).toSorted()).toEqual([1, 2, 3]);
  });

  it('halves go away from zero, below it as well', () => {
    expect([31.5, -31.5, 0.4, -0.4].map(whole)).toEqual([32, -32, 0, 0]);
  });
});

describe('money', () => {
  it('keeps every cent, however old, in a record that does not grow', () => {
    let company: Business = opened(2007, 1);
    for (let day = 1; day < 9000; day++) {
      company = { ...company, day };
      company.money = book(company, { sales: 100_00 + day, storage: -day });
    }
    const { money } = company;
    expect(money.cash).toBe(priceOf('start', 2007) + 8999 * 100_00);
    expect(money.periods.reduce((sum, p) => sum + totalOf(p.sums), 0)).toBe(money.cash);
    expect(money.periods.filter((p) => p.month)).toHaveLength(12);
    expect(money.periods.filter((p) => !p.month).map((p) => p.year)).toEqual(
      Array.from({ length: 24 }, (_, i) => 2007 + i),
    );
    expect(money.latest).toHaveLength(30);
  });

  it('the bank steps in by itself, takes 1% a month and stops at its limit', () => {
    const poor = { ...opened(2007, 1), money: { cash: 1_000_00, latest: [], periods: [] } };
    let company: Business = poor;
    const told: string[] = [];
    for (let i = 0; i < 31; i++) {
      const day = advance(company, []);
      company = day.business;
      told.push(...day.happenings.map((h) => h.kind));
    }
    expect(told.filter((kind) => kind !== 'arrivals')).toEqual(['month', 'bank']);
    // $30,000 of pay out of $1,000, and then a hundredth of what is owed.
    expect(company.money.cash).toBe(-29_000_00 - 290_00);
    expect(owed(company)).toBe(29_290_00);
    expect(spendable(company, 2007)).toBe(creditOf(2007) - 29_290_00);

    const gone = { ...poor, money: { ...poor.money, cash: -creditOf(2007) } };
    expect(isStuck(gone)).toBe(true);
    expect(waitingFor(gone)).toEqual({ for: 'money' });
    expect(advance(gone, []).business).toBe(gone);
  });
});

describe('what a design is to the company', () => {
  const company = opened(2009, 1);
  const now = middle(2009);

  it('is worked out, and says in words why it may not go on the bench', () => {
    const why = (design: Parameters<typeof mayDevelop>[0], business = company) => {
      const answer = mayDevelop(design, business);
      return answer.ok ? 'yes' : answer.why;
    };
    expect(standingOf(now, undefined)).toBe('signed');
    expect(why(now)).toBe('yes');
    expect(why({ ...now, stage: 'draft' })).toMatch(/not signed yet/);
    const later = middle(2012);
    expect(standingOf(later, company)).toBe('concept');
    expect(why(later)).toMatch(/waits for “.+” and \d+ more\. Nobody sells them yet\.$/);
    const older = middle(2007);
    expect(standingOf(older, company)).toBe('older');
    expect(mayDevelop(older, company)).toMatchObject({ ok: false, cure: 'bringUp' });
    const busy = develop(company, now)!.business;
    expect(why({ ...now, id: 'other' }, busy)).toMatch(/one bench/);
    const broke = { ...company, money: { ...company.money, cash: -creditOf(2009) + 100 } };
    expect(why(now, broke)).toMatch(/not enough money/);
  });

  it('leaves less and less to change, from the bench to the shops', () => {
    expect(freedomOf(now, company)).toBe('all');
    expect(whyFrozen(now, company)).toBe('');
    let game = startGame(now, 13);
    expect(freedomOf(now, game.business)).toBe('box');
    expect(mayScrap(now, game.business)).toBe(false);
    for (let i = 0; i < 12 && !game.business.project?.order; i++)
      game = answerOnce(untilStop(game));
    expect(freedomOf(now, game.business)).toBe('none');
    expect(whyFrozen(now, game.business)).toMatch(/ordered as it is/);
    game = untilStop(game);
    expect(standingOf(now, game.business)).toBe('selling');
    const closed = clear(seenNow(game.business), now.id)!.business;
    expect(standingOf(now, closed)).toBe('sold');
    expect(whyFrozen(now, closed)).toMatch(/starts from a copy/);
  });

  it('an older design is brought up to the year, and only changed where it no longer works', () => {
    const old = middle(2007);
    const next = modernised(old, { year: 2008 });
    expect(next.changed).toBe(false);
    expect(next.design).toEqual({ ...old, year: 2008 });
    expect(figuresOf(next.design).cost.total).toBeLessThan(figuresOf(old).cost.total);
    const ancient = modernised(signed(template(2007, 'entry')), { year: 2022 });
    expect(ancient.changed).toBe(true);
    expect(stopsOf(ancient.design)).toEqual([]);
    expect(ancient.design.year).toBe(2022);
  });
});

describe('the bench and the shops', () => {
  it('tell the garage what comes next', () => {
    const design = middle(2007);
    // One that is too thick, so that a thicker body is an answer.
    const thick = seedWhere((s) => troubleOf(design, s)?.found.kind.id === 'thickness');
    let game = startGame(design, thick);
    expect(progressOf(benchOf(game))).toMatchObject({
      next: 'prototype',
      days: 10,
      toLaunch: 60,
      shows: 'frame',
    });
    game = untilStop(game);
    expect(progressOf(benchOf(game))).toMatchObject({ next: 'prototype', days: 0, shows: 'board' });
    const changed = answerOnce(game, { prototype: 'first' });
    expect(progressOf(benchOf(changed))).toMatchObject({ next: 'lab', days: 10, share: 1 / 6 });
    // A thicker body needs a new mould.
    game = answerOnce(game, { prototype: 'second' });
    expect(progressOf(benchOf(game))).toMatchObject({ next: 'lab', days: 16, toLaunch: 56 });
    for (let i = 0; i < 12 && !game.business.project?.order; i++)
      game = answerOnce(untilStop(game));
    expect(progressOf(benchOf(game))).toMatchObject({ next: 'launch', shows: 'boxed' });
    game = untilStop(game);
    const business = advance(seenNow(game.business), game.designs).business;
    expect(pulseOf(business.products[0]!, business.day)).toMatchObject({
      week: 0,
      weeks: 16,
      last: 0,
      days: 6,
    });
  });

  it('a project can be shelved until the order, and an order needs money', () => {
    let game = untilStop(startGame(middle(2007), 13));
    expect(shelve(game.business)!.business.project).toBeNull();
    while (game.business.project!.waits !== 'plan') game = untilStop(answerOnce(game));
    const job = benchOf(game);
    const plan = planOf(job);
    expect(orderAt(plan, 999, 'none').refused).toMatch(/starts its line for 1,000/);
    expect(orderAt(plan, 60_000, 'none').refused).toMatch(/Neither the company nor the bank/);
    expect(order(job, 60_000, 'none')).toBeNull();
    expect(order(job, 12.5, 'none')).toBeNull();
    // On the bank's money it can be done, and the screen can say that cash is gone.
    const bold = orderAt(plan, 25_000, 'none');
    expect(bold.refused).toBeNull();
    expect(bold.cashAfter).toBeLessThan(0);
    expect(bold.share).toBeGreaterThan(1);
    const ordered = take(game, order(job, 12_000, 'medium'));
    expect(shelve(ordered.business)).toBeNull();
    expect(order(benchOf(ordered), 12_000, 'medium')).toBeNull();
  });

  it('a second order costs 5% more, comes after 20 days, and there is one at a time', () => {
    let game = startGame(middle(2007), 13);
    while (!game.business.products.length)
      game = answerOnce(untilStop(game), { units: () => 3000 });
    let business = seenNow(game.business);
    const [product] = business.products;
    const { id } = game.designs[0]!;
    expect(reorder(business, id, 1999)).toBeNull();
    expect(reorder(business, id, 1e7)).toBeNull();
    const cash = business.money.cash;
    business = reorder(business, id, 5000)!.business;
    expect(cash - business.money.cash).toBe(5000 * eachOf(product!).reordered);
    expect(eachOf(product!).reordered).toBe(whole(product!.unitCost * 1.05));
    expect(mayReorder(business.products[0]!, business.day)).toMatch(/on their way/);
    expect(reorder(business, id, 5000)).toBeNull();
    const kinds: string[] = [];
    for (let i = 0; i < 20; i++) {
      const day = advance(business, game.designs);
      business = day.business;
      kinds.push(...day.happenings.map((h) => h.kind));
    }
    expect(kinds).toContain('soldOut');
    expect(kinds.at(-1)).toBe('arrived');
    expect(business.products[0]).toMatchObject({ made: 8000, coming: null });
    const late = { ...business.products[0]!, launched: business.day - 100 };
    expect(mayReorder(late, business.day)).toMatch(/nobody wants it/);
  });

  it('clearing early takes what is on its way along, and the page still adds up', () => {
    let game = startGame(middle(2007), 13);
    while (!game.business.products.length)
      game = answerOnce(untilStop(game), { units: () => 9000 });
    const { id } = game.designs[0]!;
    let business = reorder(seenNow(game.business), id, 3000)!.business;
    for (let i = 0; i < 9; i++) business = advance(business, game.designs).business;
    const before = prospectOf(business.products[0]!);
    expect(before.weeks).toBe(15);
    expect(before.end.profit).toBeGreaterThan(before.clearedNow);
    business = clear(business, id)!.business;
    const [product] = business.products;
    expect(product).toMatchObject({ made: 12_000, coming: null, closed: business.day });
    expect(pageOf(product!).profit).toBe(before.clearedNow);
    expect(clear(business, id)).toBeNull();
    expect(business.showing.at(-1)).toEqual({ kind: 'closed', design: id });
  });

  it('a campaign is judged afterwards in the units it was promised in', () => {
    const { business } = playThrough(middle(2007), 13, { units: () => 20_000 });
    const [product] = business.products;
    const { adds, margin, cost } = campaignResult(product!)!;
    // A fifth more people saw it, so a sixth of those who bought it came because of it.
    expect(adds / product!.demand).toBeCloseTo(1 / 6, 2);
    expect(margin).toBe(adds * eachOf(product!).margin);
    expect(cost).toBe(80_000_00);
    const short = playThrough(middle(2007), 13, { units: () => 3000 }).business.products[0]!;
    // Where everything would have been sold anyway, it did nothing.
    expect(campaignResult(short)!.adds).toBe(0);
    const silent = playThrough(middle(2007), 13, { campaign: 'none' }).business.products[0]!;
    expect(campaignResult(silent)).toBeNull();
  });

  it('the reviewers know what stood out, and blame nothing where nothing was wrong', () => {
    const plain = playThrough(middle(2007), 13);
    const review = reviewOf(plain.business.products[0]!, plain.designs[0]!);
    expect(review.weakest.line.text).toMatch(/fixed focus/);
    expect(review.weakest.cure!.what).toMatch(/autofocus/);
    expect(review.stoodOut.worst!.effect).toBe(0);
    expect(review.score).toBe(plain.business.products[0]!.score);
    const fine = playThrough(signed({ ...template(2020, 'top'), aim: 'power' }), 5);
    expect(reviewOf(fine.business.products[0]!, fine.designs[0]!).stoodOut.worst).toBeNull();
  });

  it('a new year stops the clock with its news', () => {
    const game = playThrough(middle(2007), 13);
    let business = seenNow(game.business);
    while (!waitingFor(business)) business = advance(business, game.designs).business;
    expect(waitingFor(business)).toEqual({ for: 'eyes', showing: { kind: 'year', year: 2008 } });
    expect(dateOn(2007, business.day)).toMatchObject({ year: 2008, month: 1, day: 1 });
  });

  it('after the last year of the catalogue a new year is a day like any other', () => {
    let business: Business = { ...opened(2026, 1), day: 360 };
    const kinds: string[] = [];
    for (let i = 0; i < 20; i++) {
      const day = advance(business, []);
      business = day.business;
      kinds.push(...day.happenings.map((h) => h.kind));
    }
    expect(dateOn(2026, business.day).year).toBe(2027);
    expect(kinds).toEqual(['month']);
    expect(business.showing).toEqual([]);
    expect(newsOf(2030)).toEqual(newsOf(2026));
  });
});

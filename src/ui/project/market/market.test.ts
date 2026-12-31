import { describe, expect, it } from 'vitest';
import {
  groupCards,
  type Job,
  LEAST_ORDER,
  largestOrder,
  orderAt,
  planOf,
  suitingOrder,
  waitingFor,
} from '../../../business';
import { middle } from '../../../business/testing/phones';
import { answered, benchOf, startGame, untilStop } from '../../../business/testing/play';
import type { BuyerId } from '../../../design/types';
import { axisOf } from './axis';
import { billAfter, billBefore, earnedAt, paidAt } from './bill';
import { hillOf } from './hill';
import { profitStory } from './profitStory';
import { scaleOf } from './scale';
import { offerFor } from './sums';
import { whyPrice } from './why';

/** The middle phone of a year, waiting for its price. */
function atThePrice(year: number, aim: BuyerId = 'everyday'): Job {
  let game = startGame({ ...middle(year), aim }, 3);
  for (;;) {
    game = untilStop(game);
    const waiting = waitingFor(game.business);
    if (waiting?.for !== 'answer') throw new Error('It never came to its price');
    if (waiting.stop === 'price') return benchOf(game);
    game = answered(game, waiting.stop, {});
  }
}
const YEARS = [2007, 2013, 2020, 2026];
const GROUPS: BuyerId[] = ['students', 'everyday', 'creators', 'power', 'business'];

describe('what a price brings', () => {
  it('is what the launch plan begins with', () => {
    for (const year of YEARS) {
      const job = atThePrice(year);
      const offer = offerFor(job, job.design.aim);
      const now = offer.answer(offer.price);
      const order = orderAt(planOf(job), now.phones.middle, 'none');
      expect(now.profit.middle).toBe(order.ends.middle.profit);
      expect(now.phones).toEqual(planOf(job).campaigns.none.phones);
    }
  });

  it('lies between its worst and its best at every price, and no price is marked as the right one', () => {
    for (const year of YEARS)
      for (const { id } of groupCards(atThePrice(year))) {
        const { answer, dial, outlook } = offerFor(atThePrice(year), id);
        const { spots } = hillOf(answer, dial);
        expect(spots[0]!.price).toBe(dial.min);
        expect(spots.at(-1)!.price).toBe(dial.max);
        for (const { profit, phones } of spots) {
          expect(phones.low).toBeLessThanOrEqual(phones.middle);
          expect(phones.middle).toBeLessThanOrEqual(phones.high);
          expect(profit.low).toBeLessThanOrEqual(Math.max(0, profit.high));
        }
        // What the buyers may pay can be seen on the dial.
        expect(outlook.willPay.low).toBeGreaterThanOrEqual(dial.min);
        expect(outlook.willPay.high).toBeLessThanOrEqual(dial.max);
      }
  });

  it('is told beside the fair price', () => {
    const job = atThePrice(2007);
    const { answer, fair, dial, outlook } = offerFor(job, 'everyday');
    const says = (price: number) =>
      whyPrice(answer(price), answer(fair), answer(dial.min), outlook, job);
    expect(says(fair)).toContain('Nobody knows your name');
    expect(says(fair * 1.1)).toMatch(
      /^10% over the fair price: 0\.6 off the score, and \d+% fewer/,
    );
    expect(says(fair * 0.9)).toMatch(/^10% under the fair price: \d+% more buyers, at \$\d/);
    expect(says(fair * 0.75)).toContain('wins nobody new');
    expect(says(dial.min)).toContain('costs more to make');
  });
});

describe('how a profit adds up', () => {
  it('leaves only repairs and storage for the last line', () => {
    for (const year of YEARS)
      for (const aim of GROUPS) {
        const plan = planOf(atThePrice(year, aim));
        const made = Math.max(LEAST_ORDER, suitingOrder(plan, 'small'));
        const { sold, profit } = orderAt(plan, made, 'small').ends.middle;
        const { price, unitCost, spent } = plan;
        const campaign = plan.campaigns.small.cost;
        const { lines } = profitStory({ made, sold, price, unitCost, spent, campaign, profit });
        const last = lines!.at(-1)!.amount;
        expect(last).toBeGreaterThan(0);
        expect(last).toBeLessThan(made * unitCost * 0.12);
      }
  });
});

describe('money out against phones sold', () => {
  it('counts what really comes in, also where a phone is sold at a loss', () => {
    const job = atThePrice(2007, 'students');
    const plan = planOf(job);
    const { received } = billAfter(plan, orderAt(plan, 8000, 'none'), 0);
    expect(received).toBe(offerFor(job, 'students').answer(plan.price).received);
    expect(received).toBeLessThan(plan.unitCost);
  });

  it('crosses where the figures say that the money is back', () => {
    const job = atThePrice(2007);
    const offer = offerFor(job, 'everyday');
    const now = offer.answer(offer.fair);
    const before = billBefore(now, offer.spent, offer.unitCost);
    const plan = planOf(job);
    const after = billAfter(plan, orderAt(plan, 12_000, 'small'), plan.campaigns.small.cost);
    for (const bill of [before, after]) {
      const { back } = bill;
      expect(earnedAt(bill, back!)).toBeGreaterThanOrEqual(paidAt(bill, back!));
      expect(earnedAt(bill, back! - 1)).toBeLessThan(paidAt(bill, back! - 1));
    }
  });

  it('never comes back when there are too few phones to sell', () => {
    const plan = planOf(atThePrice(2007));
    const small = billAfter(plan, orderAt(plan, LEAST_ORDER, 'large'), plan.campaigns.large.cost);
    expect(small.back).toBeNull();
    expect(earnedAt(small, 50_000)).toBe(earnedAt(small, LEAST_ORDER));
  });

  it('has room for everything that can be tried', () => {
    for (const year of YEARS)
      for (const aim of GROUPS) {
        const job = atThePrice(year, aim);
        const plan = planOf(job);
        const { most, top, every } = axisOf(plan, 0);
        for (const { id, cost, phones } of Object.values(plan.campaigns)) {
          expect(phones.high).toBeLessThan(most);
          const units = Math.max(LEAST_ORDER, suitingOrder(plan, id));
          expect(units).toBeLessThan(most);
          const bill = billAfter(plan, orderAt(plan, units, id), cost);
          expect(paidAt(bill, 0)).toBeLessThan(top);
        }
        expect(most / every).toBeGreaterThanOrEqual(4);
        expect(most / every).toBeLessThanOrEqual(9);
      }
  });

  it('stretches for an order that was typed beyond the ruler', () => {
    const plan = planOf(atThePrice(2007));
    const units = largestOrder(plan, 'none');
    expect(axisOf(plan, units).most).toBeGreaterThan(units);
    expect(axisOf(plan, 0).most).toBeLessThan(units);
  });

  it('keeps its scale while a price is tried', () => {
    const { answer, dial } = offerFor(atThePrice(2007), 'everyday');
    const answers = hillOf(answer, dial).spots.map((s) => answer(s.price));
    const { most, top } = scaleOf(answers);
    for (const { phones, received } of answers) {
      expect(phones.high).toBeLessThan(most);
      expect(phones.high * received).toBeLessThan(top);
    }
  });
});

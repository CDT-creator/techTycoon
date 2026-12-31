import { expect, it } from 'vitest';
import { klasses, template } from '../../design/templates';
import { opened } from '../open';
import { printed, printedParts, scoreOf } from '../points';
import { firstWeekOf } from '../sale/firstWeek';
import { anyLuck, comesOut } from '../testing/launched';
import { dice, pick } from '../testing/phones';
import type { Product } from '../types';
import { buyersIn100, meaningOf, stockLine, titleOf } from './total';

const roll = dice(31);
const products = [2007, 2011, 2016, 2021, 2026].flatMap((year) =>
  klasses.flatMap((klass) =>
    Array.from({ length: 12 }, (_, seed): Product => {
      const design = {
        ...template(year, klass),
        aim: pick(['students', 'everyday', 'power'] as const, roll),
      };
      return comesOut(opened(year, seed), design, anyLuck(roll)).products[0]!;
    }),
  ),
);

it('prints four marks that add up to the printed score', () => {
  for (const { parts, score } of products) {
    const marks = Object.values(printedParts(parts));
    const tenths = marks.reduce((sum, mark) => sum + Math.round(mark * 10), 0);
    expect(tenths).toBe(Math.round(printed(score) * 10));
  }
  const awkward = { fit: 2.4, value: 1.79, reliability: 1.2, design: 0.5 };
  expect(printed(scoreOf(awkward))).toBe(5.9);
  expect(printedParts(awkward)).toEqual({ fit: 2.4, value: 1.8, reliability: 1.2, design: 0.5 });
});

it('calls a better phone something better', () => {
  const titles = [0, 2.9, 3, 4.2, 5, 6.1, 7, 7.96, 9.4].map(titleOf);
  expect(titles[0]).toBe(titles[1]);
  expect(titleOf(7.96)).toBe(titleOf(8));
  expect(new Set(titles).size).toBe(8);
});

it('says what a total means, in whole sentences with true numbers', () => {
  for (const product of products) {
    const lines = meaningOf(product, [product]);
    expect(lines.length).toBeGreaterThanOrEqual(3);
    for (const line of lines) expect(line).toMatch(/^[A-Z][^{}]*\.$/);
    expect(lines.join(' ')).not.toMatch(/undefined|NaN|Infinity/);
    const buy = buyersIn100(product);
    expect(buy).toBeGreaterThanOrEqual(0);
    expect(buy).toBeLessThanOrEqual(100);
    if (buy) expect(lines[0]).toContain(` ${buy} will buy one`);
    // Where the price is fair, that is the very share the sales are worked out from.
    const { demand, order, price, fair } = product;
    if (price >= fair) expect(Math.abs((demand / order.reach) * 100 - buy)).toBeLessThan(1);
    expect(lines.join(' ').includes('low price')).toBe(price < fair * 0.976);
  }
});

it('compares the room in the shops with what the last phone was given', () => {
  const [one, two] = products;
  const room = (score: number, before?: number) => {
    const now = { ...two!, launched: 200, score };
    const all = before === undefined ? [now] : [{ ...one!, launched: 100, score: before }, now];
    return meaningOf(now, all).at(-1);
  };
  expect(room(7.7)).toMatch(/a little more room/);
  expect(room(7.7, 8.5)).toMatch(/a little less room/);
  expect(room(8.1, 8.8)).toMatch(/a little less room/);
  expect(room(7.7, 7.7)).toMatch(/as much room/);
  expect(room(5, 0)).toMatch(/a little more room/);
});

it('sees after a week whether the order was right', () => {
  const [product] = products.filter((p) => p.demand > 4000 && p.demand < 14_000);
  const ordered = (units: number): Product => ({
    ...product!,
    made: units,
    order: { ...product!.order, units },
    tally: { ...product!.tally, stock: units },
  });
  const line = (units: number) => stockLine(firstWeekOf(ordered(units)), ordered(units));
  expect(line(100)).toMatch(/^At this pace all 100 are gone within the week/);
  expect(line(product!.demand * 0.6)).toMatch(/gone in week \d+\. A second order takes 20 days\.$/);
  expect(line(product!.demand * 2)).toMatch(/will do, and about [\d,]+ will be left\.$/);
});

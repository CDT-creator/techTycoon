/** The world outside: rivals that bring something out, people who have seen it before, and what a month costs. */
import { expect, it } from 'vitest';
import type { PhoneDesign } from '../design/types';
import { monthlyOf } from './crew';
import { opened } from './open';
import { buyingShare } from './price/temper';
import { heardOf, newcomersFor, paceOf } from './rivalry';
import { wantedIn, wantedInAll } from './sale/week';
import { seenBefore } from './seenBefore';
import { anyLuck, comesOut } from './testing/launched';
import { dice, middle, signed } from './testing/phones';

const model = middle(2008);
/** A company that opened in 2008 and has sold one phone early in that year. */
const company = comesOut(opened(2008, 3), model, { ...anyLuck(dice(1)), when: 0.1, claims: null });
/** The day on which the Keep of Castellan came out: 15 September 2008. */
const KEEP = 258;

it('a rival is heard of two months before, by its maker and its day, once a phone of ours is out', () => {
  const at = (day: number) => heardOf({ ...company, day }).map(({ day }) => day);
  expect(at(KEEP - 61)).toEqual([]);
  expect(at(KEEP - 60)).toEqual([KEEP]);
  expect(at(KEEP)).toEqual([]);
  expect(heardOf({ ...opened(2008, 3), day: KEEP - 30 })).toEqual([]);
});

it('its new phone takes most in its first week, and nothing after eight', () => {
  const launch = KEEP - 21;
  const list = newcomersFor(model, 'everyday', company, launch, 16);
  expect(list).toHaveLength(1);
  expect(list[0]!.week).toBe(4);
  const pace = paceOf(list, 16)!;
  expect(pace.slice(0, 3)).toEqual([1, 1, 1]);
  expect(pace[3]).toBeLessThan(0.8);
  for (let i = 4; i < 12; i++) expect(pace[i]!).toBeGreaterThanOrEqual(pace[i - 1]!);
  expect(pace.slice(11)).toEqual([1, 1, 1, 1, 1]);
  // The weeks still add up to the whole.
  const deal = { demand: 9000, score: 7, pace };
  const weeks = pace.map((_, i) => wantedIn(i + 1, deal));
  expect(weeks.reduce((a, b) => a + b, 0)).toBe(wantedInAll(deal));
  expect(wantedInAll(deal)).toBeLessThan(9000);
  // The first phone of a company meets nobody.
  expect(newcomersFor(model, 'everyday', opened(2008, 3), launch, 16)).toEqual([]);
});

it('people walk past what they have seen, and fewer of them for every new thing', () => {
  const day = company.products[0]!.launched + 90;
  const seen = (design: PhoneDesign, on = day) =>
    seenBefore(design, 'everyday', company.products, [model], on).share;
  const again = signed(model, 'again');
  const painted: PhoneDesign = { ...again, back: { ...again.back, colour: '#123456' } };
  const quicker: PhoneDesign = { ...painted, inside: { ...painted.inside, chip: 'other' } };
  expect(seen(again)).toBe(0.6);
  expect(seen(painted)).toBeLessThan(seen(again));
  expect(seen(quicker)).toBeLessThan(seen(painted));
  expect(seen(again, day + 730)).toBe(0);
  expect(seenBefore(again, 'power', company.products, [model], day).share).toBe(0);
});

it('the garage looks after one model by itself, and hires somebody for every further one', () => {
  const [one] = company.products;
  const sold = (n: number) => ({ ...one!, tally: { ...one!.tally, weeks: [n] } });
  const month = (...products: (typeof one)[]) =>
    monthlyOf({ ...company, products: products.map((p) => p!) });
  expect(month(sold(12_480))).toMatchObject({ hired: 0, crew: 0 });
  expect(month(sold(4000), sold(4000))).toMatchObject({ hired: 1, models: 2 });
  expect(month(sold(26_000))).toMatchObject({ hired: 2 });
  expect(month(sold(26_000)).total).toBeGreaterThan(month(sold(100)).total);
  // Two years later nobody rings any more.
  expect(monthlyOf({ ...company, day: one!.launched + 730 }).models).toBe(0);
});

it('students flee from a dear price, and firms hardly notice it', () => {
  const at = (group: 'students' | 'everyday' | 'business', price: number) =>
    buyingShare({ group, price, fair: 200, worth: 200, score: 7, word: 0 });
  const kept = (group: Parameters<typeof at>[0]) => {
    // The reviewers take the same off for all of them.
    const dear = buyingShare({ group, price: 230, fair: 200, worth: 200, score: 6.1, word: 0 });
    return dear / at(group, 200);
  };
  expect(kept('students')).toBeLessThan(kept('everyday'));
  expect(kept('everyday')).toBeLessThan(kept('business'));
  expect(at('students', 160) / at('students', 200)).toBeGreaterThan(
    at('business', 160) / at('business', 200),
  );
});

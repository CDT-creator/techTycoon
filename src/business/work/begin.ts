import { isOut } from '../../design/days';
import type { PhoneDesign } from '../../design/types';
import { figuresOf, partsIn } from '../../design/worked';
import { monthlyOf, nextModelCosts } from '../crew';
import { isMonthEnd, shelvesToday, yearToday } from '../calendar';
import { priceOf } from '../level';
import { cents } from '../rounding';
import type { Business, Cents, Project } from '../types';
import { daysFor, scheduleFrom } from './schedule';

/** What it takes to bring a signed phone to the shops, before anybody decides to. */
export interface Beginning {
  days: number;
  stops: Project['stops'];
  /** Bills that come whatever is decided on the way: the lab, and tools and papers for the factory. */
  test: Cents;
  tooling: Cents;
  /** Pay and rent at the month ends on the way. */
  pay: Cents;
  /** What looking after one more model adds to every month, for two years. */
  after: Cents;
  /** Making one phone. */
  each: Cents;
  /** Phones that the money in hand would still buy after all that, without the bank. */
  phones: number;
}
export function beginningOf(design: PhoneDesign, business: Business): Beginning {
  const { opened, day, money, products } = business;
  const year = yearToday(business);
  const days = daysFor(design, products.length === 0);
  const months = Array.from({ length: days }, (_, i) => day + i + 1).filter((d) =>
    isMonthEnd(opened, d),
  ).length;
  const [test, tooling, pay] = [
    priceOf('test', year),
    priceOf('tooling', year),
    months * monthlyOf(business).total,
  ];
  const each = cents(figuresOf(design).cost.total);
  const left = money.cash - test - tooling - pay;
  return {
    days,
    stops: scheduleFrom(day, days),
    test,
    tooling,
    pay,
    after: nextModelCosts(business),
    each,
    phones: Math.max(0, Math.floor(left / each)),
  };
}

/** The year in which the last part of a phone goes on sale, or null when it waits for none. */
export function waitsUntil(
  design: PhoneDesign,
  clock: Pick<Business, 'opened' | 'day'>,
): number | null {
  const shelves = { ...shelvesToday(clock), own: design.own };
  return partsIn(design).find(({ part }) => !isOut(part, shelves))?.part.year ?? null;
}

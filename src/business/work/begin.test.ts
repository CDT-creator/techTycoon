import { expect, it } from 'vitest';
import { template } from '../../design/templates';
import type { PhoneDesign } from '../../design/types';
import { waitsFor } from '../standing';
import { develop } from '../decide';
import { opened } from '../open';
import { beginningOf, waitsUntil } from './begin';

const signed = (year: number): PhoneDesign => ({
  ...template(year, 'middle', '01-01'),
  id: 'm',
  stage: 'locked',
});

it('says what the first phone takes: 60 days, two month ends and two bills', () => {
  const company = opened(2007, 1);
  const begin = beginningOf(signed(2007), company);
  expect(begin).toMatchObject({ days: 60, test: 25_000_00, tooling: 120_000_00, pay: 60_000_00 });
  expect(begin.phones).toBe(Math.floor((company.money.cash - 205_000_00) / begin.each));
  // It is what really happens when it goes on the bench.
  expect(develop(company, signed(2007))!.business.project!.stops).toEqual(begin.stops);
});

it('never counts phones that nobody could pay for', () => {
  const poor = opened(2007, 1);
  const broke = { ...poor, money: { ...poor.money, cash: 1000 } };
  expect(beginningOf(signed(2007), broke).phones).toBe(0);
});

it('names the year of the last part a concept waits for', () => {
  const clock = { opened: 2007, day: 0 };
  expect(waitsUntil(signed(2007), clock)).toBeNull();
  const later = { ...template(2016, 'top'), id: 'c' };
  expect(waitsFor(later, clock).length).toBeGreaterThan(0);
  expect(waitsUntil(later, clock)).toBeGreaterThan(2012);
  expect(waitsUntil(later, clock)).toBeLessThanOrEqual(2016);
  expect(waitsUntil(later, { opened: 2017, day: 0 })).toBeNull();
});

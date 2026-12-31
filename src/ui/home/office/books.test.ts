import { expect, it } from 'vitest';
import type { Period } from '../../../business';
import { booksOf } from './books';

const periods: Period[] = [
  { year: 2007, sums: { opening: 100, pay: -30 } },
  { year: 2008, month: 1, sums: { pay: -30, sales: 90, storage: -5, returns: -40 } },
];

it('turns the months round, and puts what came in before what went out', () => {
  const [now, before] = booksOf(periods);
  expect(now).toMatchObject({ key: '2008-1', title: 'January 2008', income: 90, costs: -75 });
  expect(now!.lines.map((l) => l.name)).toEqual([
    'Received from sales',
    'Phones brought back',
    'Pay and rent',
    'Storage',
  ]);
  expect(before).toMatchObject({ key: '2007', title: 'All of 2007', change: 70 });
});

it('counts every month of a year into it, also those with a page of their own', () => {
  const [february, january, year] = booksOf([
    { year: 2009, sums: { pay: -30, tooling: -300 } },
    { year: 2009, month: 2, sums: { pay: -30, sales: 500 } },
    { year: 2010, month: 1, sums: { pay: -40 } },
  ]);
  expect(year).toMatchObject({ title: 'All of 2009', income: 500, costs: -360, change: 140 });
  expect(year!.lines).toContainEqual({ kind: 'pay', name: 'Pay and rent', amount: -60 });
  expect([january!.change, february!.change]).toEqual([470, -40]);
});

it('has pages whose lines add up to the change', () => {
  for (const page of booksOf(periods))
    expect(page.lines.reduce((sum, l) => sum + l.amount, 0)).toBe(page.change);
});

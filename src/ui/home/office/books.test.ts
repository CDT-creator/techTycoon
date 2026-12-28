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

it('has pages whose lines add up to the change', () => {
  for (const page of booksOf(periods))
    expect(page.lines.reduce((sum, l) => sum + l.amount, 0)).toBe(page.change);
});

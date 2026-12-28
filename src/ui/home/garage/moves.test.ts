import { expect, it } from 'vitest';
import type { Payment } from '../../../business';
import { moveOf, paidSince } from './moves';

const pay: Payment = { day: 30, kind: 'pay', amount: -30_000_00 };
const sales: Payment = { day: 31, kind: 'sales', amount: 388_224_00, design: 'a' };
const storage: Payment = { day: 31, kind: 'storage', amount: -3_000_00, design: 'a' };

it('finds what was paid since the player last looked', () => {
  expect(paidSince([sales, storage, pay], pay)).toEqual([sales, storage]);
  expect(paidSince([pay], pay)).toEqual([]);
  // Another company, or a copy: nothing in it is news.
  expect(paidSince([sales, pay], { ...pay })).toEqual([]);
  expect(paidSince([sales], undefined)).toEqual([]);
});

it('says what money was for, and adds up what came together', () => {
  expect(moveOf([])).toBeNull();
  expect(moveOf([pay])).toMatchObject({ amount: -30_000_00, name: 'Pay and rent' });
  expect(moveOf([storage, sales])).toMatchObject({
    amount: 385_224_00,
    name: 'Received from sales and 1 more',
  });
});

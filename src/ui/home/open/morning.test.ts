import { expect, it } from 'vitest';
import { YEARS } from '../../../design/years';
import { blankPhone } from '../blank';
import { keptPhones, morningOf } from './morning';

it('has a purse, a rent, a cost and rivals for every year', () => {
  expect(morningOf(2007).map((f) => f.value)).toEqual([
    '$2,500,000',
    '$30,000',
    '$120',
    expect.stringMatching(/^\d+ rivals$/),
  ]);
  for (const year of YEARS)
    for (const { value } of morningOf(year)) expect(value, `${year}`).toMatch(/[1-9]/);
});

it('says what becomes of phones that were drawn before there was a calendar', () => {
  const [old, late] = [blankPhone(2007), blankPhone(2019)];
  expect(keptPhones([], 2007)).toBe('');
  expect(keptPhones([{ ...old, name: 'Kite' }], 2007)).toBe(
    'Kite comes with you, and everything in it is on sale that morning.',
  );
  expect(keptPhones([{ ...late, name: 'Kite' }], 2007)).toMatch(/^Kite comes with you. It waits/);
  expect(keptPhones([old, late], 2007)).toContain('One waits on the shelf as a concept');
  expect(keptPhones([old, late, late], 2007)).toContain('2 wait on the shelf as concepts');
  expect(keptPhones([late, late], 2007)).toContain('Each waits');
  expect(keptPhones([late, late], 2026)).toContain('is on sale that morning');
});

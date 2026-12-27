import { expect, it } from 'vitest';
import { monogram } from './logo';

it('takes the first letters of the first two words', () => {
  expect(monogram('Harbour Light')).toBe('HL');
  expect(monogram('tiny loud machines')).toBe('TL');
  expect(monogram('Northwind')).toBe('N');
  expect(monogram('Studio 54')).toBe('S5');
});

it('skips words without a letter, and signs before the first one', () => {
  expect(monogram('Kettle & Spark')).toBe('KS');
  expect(monogram('(Moth) + Lamp')).toBe('ML');
});

it('always has something to print', () => {
  expect(monogram('&')).toBe('&');
  expect(monogram('  ')).toBe('T');
});

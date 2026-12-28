import { expect, it } from 'vitest';
import { lookIn, looks } from './selwick';
import { FIRST_YEAR, YEARS } from './years';

it('gives every year of the game a look, from the first one on', () => {
  expect(looks[0].from).toBe(FIRST_YEAR);
  expect(YEARS.every((year) => lookIn({ year }).from <= year)).toBe(true);
  expect([2009, 2010, 2014, 2026].map((year) => lookIn({ year }).name)).toEqual([
    'Cloth',
    'Satin',
    'Tape',
    'Loom',
  ]);
});
it('keeps each look for a few years, and has each one worn', () => {
  for (const [i, { from }] of looks.entries())
    expect((looks[i + 1]?.from ?? YEARS.at(-1)! + 1) - from).toBeGreaterThan(1);
  expect(new Set(YEARS.map((year) => lookIn({ year }))).size).toBe(looks.length);
});

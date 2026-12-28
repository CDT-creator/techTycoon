import { expect, it } from 'vitest';
import { rivals } from '../../design/presets';
import { klasses, template } from '../../design/templates';
import { factsOf, figuresOf } from '../../design/worked';
import { YEARS } from '../../design/years';
import { opened } from '../open';
import { anyLuck, comesOut } from '../testing/launched';
import { dice } from '../testing/phones';
import { bestOf, HIGHLIGHTS } from './best';

const roll = dice(12);
const shown = [
  ...YEARS.flatMap((year) => klasses.map((klass) => template(year, klass))),
  ...rivals.map(({ design }) => design),
].map((design) => {
  const [product] = comesOut(opened(design.year, 3), design, anyLuck(roll)).products;
  return { design, product: product!, best: bestOf(product!, design) };
});

it('finds three things to show about any phone, each in a place of its own', () => {
  for (const { best } of shown) {
    expect(best).toHaveLength(HIGHLIGHTS);
    expect(new Set(best.map((b) => b.shown)).size).toBe(HIGHLIGHTS);
    // Three times the same words would be a slip of the maker, on the evening that matters.
    expect(new Set(best.map((b) => b.line)).size).toBe(HIGHLIGHTS);
    for (const { big, line } of best) {
      expect(big).toMatch(/^[A-Z\d]/);
      expect(big.length, big).toBeLessThanOrEqual(44);
      expect(line).toMatch(/^[A-Z].*\.$/);
      expect(line.length, line).toBeLessThanOrEqual(64);
      expect(`${big} ${line}`).not.toMatch(/undefined|NaN|!|  /);
    }
  }
});

it('says only what is true, and claims no more than the verdict does', () => {
  let ahead = 0;
  for (const { design, best } of shown) {
    const { hours } = figuresOf(design).battery;
    const facts = factsOf(design);
    for (const { big, line } of best) {
      const text = `${big} ${line}`;
      if (/hours/.test(text)) expect(text).toContain(`${hours} hours`);
      if (/ mm/.test(text)) expect(text).toContain(`${Number(facts.body.thickness.toFixed(1))}`);
      if (/on sale|in the shops/.test(text)) ahead++;
    }
  }
  // An ordinary phone is seldom ahead of everybody.
  expect(ahead).toBeGreaterThan(5);
  expect(ahead).toBeLessThan(shown.length);
});

import { describe, expect, it } from 'vitest';
import { klasses, template } from '../design/templates';
import { stations } from '../design/stations';
import { YEARS } from '../design/years';
import { bugRows, bugsIn, drawBugs } from './bugs';
import { lessonsOf } from './sale/lessons';
import { paymentName } from './sale/page';
import { anyPhone, dice } from './testing/phones';
import { playThrough } from './testing/play';
import type { PaymentKind } from './types';

const roll = dice(99);
const phones = Array.from({ length: 80 }, () => anyPhone(roll));
/** Things the game does not have yet, and words it does not use. */
const NOT_YET = /research|patch|staff|office level|contract|award|patent|store of your own/i;
const HYPE = /!|amazing|awesome|revolution|game.?chang|unleash|seamless/i;

describe('bugs', () => {
  it('are many, each with a name for its tag, a sentence and a bench', () => {
    expect(bugRows.length).toBeGreaterThanOrEqual(60);
    const ids = bugRows.map(([id]) => id);
    expect(new Set(ids).size).toBe(ids.length);
    const names = bugRows.map(([, , , name]) => name);
    expect(new Set(names).size).toBe(names.length);
    for (const [id, place, , name] of bugRows) {
      expect(
        stations.some((s) => s.id === place.split('/')[0]),
        id,
      ).toBe(true);
      expect(name.length, name).toBeLessThanOrEqual(22);
      expect(name).toMatch(/^[A-Z][^.]*$/);
    }
  });

  it('fit the phone they are found in, in every year', () => {
    for (const year of YEARS)
      for (const klass of klasses) {
        const design = template(year, klass);
        const bugs = bugsIn(drawBugs(design, year, 20), design);
        // Twice as many as the most a phone can have, so there is always another one.
        expect(bugs).toHaveLength(20);
        for (const { text, grave } of bugs) {
          expect(text).toMatch(/^[A-Z].*\.$/s);
          expect(text).not.toMatch(/undefined|NaN/);
          expect(text).not.toMatch(NOT_YET);
          expect(text).not.toMatch(HYPE);
          expect([1, 2, 3]).toContain(grave);
        }
        expect(bugs.map((b) => b.grave)).toEqual(
          bugs.map((b) => b.grave).toSorted((a, b) => b - a),
        );
      }
    const flat = bugsIn(
      bugRows.map(([id]) => id),
      template(2007, 'entry'),
    );
    expect(flat).toHaveLength(bugRows.length);
  });

  it('come from what is special in a phone before they come from what every phone has', () => {
    const special = phones.map((design) => {
      const first = bugsIn(drawBugs(design, 5, 6), design);
      return first.filter((b) => b.own).length / first.length;
    });
    expect(special.reduce((a, b) => a + b, 0) / special.length).toBeGreaterThan(0.5);
  });
});

describe('words on the last page', () => {
  it('every payment has a name', () => {
    // prettier-ignore
    const kinds: PaymentKind[] = ['opening', 'sales', 'clearance', 'production', 'reorder', 'tooling', 'test', 'market', 'campaign', 'cure', 'fix', 'storage', 'returns', 'repairs', 'pay', 'interest'];
    for (const kind of kinds) expect(paymentName(kind)).toMatch(/^[A-Z]/);
  });

  it('there is always a lesson, with a number, and the dearest comes first', () => {
    const styles = [
      {},
      { units: (middle: number) => middle * 2 },
      { units: (middle: number) => middle * 0.4 },
      { price: 1.2 },
      { price: 0.8, rush: true },
      { fault: 'ship' as const, rounds: 3 as const, campaign: 'large' as const },
    ];
    const seen = new Set<string>();
    for (const [i, design] of phones.slice(0, 18).entries()) {
      const { business, designs } = playThrough(design, i * 7 + 1, styles[i % styles.length]);
      const [product] = business.products;
      if (!product) continue;
      const lessons = lessonsOf(product, designs[0]!);
      expect(lessons.length).toBeGreaterThan(0);
      expect(lessons.length).toBeLessThanOrEqual(4);
      expect(lessons.map((l) => l.worth)).toEqual(
        lessons.map((l) => l.worth).toSorted((a, b) => b - a),
      );
      for (const { id, text, cure } of lessons) {
        seen.add(id);
        for (const words of [text, cure]) {
          expect(words).toMatch(/^[A-Z].*\.$/s);
          expect(words).not.toMatch(NOT_YET);
          expect(words).not.toMatch(/undefined|NaN|Infinity/);
        }
      }
    }
    expect(seen).toContain('stock');
    expect(seen).toContain('price');
    expect(seen).toContain('fit');
  }, 40_000);
});

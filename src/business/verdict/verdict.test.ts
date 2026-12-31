import { describe, expect, it } from 'vitest';
import { buyers } from '../../design/buyers';
import { rivals, starters } from '../../design/presets';
import { klasses, template } from '../../design/templates';
import type { PhoneDesign } from '../../design/types';
import { YEARS } from '../../design/years';
import { MOST } from '../points';
import { fairFor } from '../price/fair';
import { anyPhone, dice, middle } from '../testing/phones';
import { cureFor } from './cures';
import { type PartVerdict, type Reviewed, verdictOn } from './index';
import { looksFor } from './looks';

const roll = dice(4711);
const phones = [
  ...Array.from({ length: 200 }, () => anyPhone(roll)),
  ...rivals.map((r) => r.design),
  ...starters,
];
const reviewed = (design: PhoneDesign, over: Partial<Reviewed> = {}): Reviewed => {
  const fair = fairFor(design, design.aim).price;
  return {
    design,
    shop: { year: design.year },
    group: design.aim,
    price: fair,
    fair,
    bugs: 4,
    rounds: 1,
    fault: null,
    fans: 0,
    ...over,
  };
};
const sum = (part: PartVerdict) => part.lines.reduce((total, { effect }) => total + effect, 0);

describe('the verdict', () => {
  it('adds up, part by part and line by line, whatever the phone, the price and the answers', () => {
    for (const design of phones) {
      const fair = fairFor(design, design.aim).price;
      const { score, parts } = verdictOn(
        reviewed(design, {
          price: Math.round(fair * (0.6 + roll())),
          bugs: Math.floor(roll() * 14),
          rounds: 1 + Math.floor(roll() * 3),
          fault: roll() < 0.3 ? 'seam' : null,
          fans: roll() * 40_000,
        }),
      );
      for (const part of Object.values(parts)) {
        expect(sum(part), `${design.name}: ${part.name}`).toBeCloseTo(part.value, 6);
        expect(part.value).toBeGreaterThanOrEqual(0);
        expect(part.value).toBeLessThanOrEqual(MOST[part.id]);
        expect(part.lines).toContain(part.cause);
        for (const line of part.lines) expect(line.text).toMatch(/^[A-Z0-9$“].*[.]$/s);
      }
      const together = Object.values(parts).reduce((total, { value }) => total + value, 0);
      expect(score).toBeCloseTo(together, 6);
      // As they are printed, the four parts add up to the printed score as well.
      const printed = Object.values(parts).reduce(
        (t, { value }) => t + Math.round(value * 10 + 1e-6),
        0,
      );
      expect(Math.abs(printed / 10 - score)).toBeLessThan(0.051);
    }
  }, 30_000);

  it('gives the middle phone of 2007 its 7.1', () => {
    const { score, parts } = verdictOn(reviewed(middle(2007)));
    expect(score).toBe(7.1);
    expect(parts.fit.value).toBe(2.4);
    expect(parts.design.value).toBe(0.5);
    expect(parts.fit.cause).toMatchObject({ place: { bench: 'optics' } });
  });

  it('is worse for bugs, heat, a shipped fault and a dear price, and never for more tests', () => {
    const score = (over: Partial<Reviewed>) => verdictOn(reviewed(middle(2007), over)).score;
    expect(score({ bugs: 6 })).toBeCloseTo(6.9, 6);
    expect(score({ fault: 'seam' })).toBeCloseTo(6.7, 6);
    expect(score({ price: 264 })).toBeCloseTo(6.5, 6);
    expect(score({ price: 200 })).toBe(7.1);
    expect(score({ rounds: 3 })).toBeCloseTo(7.4, 6);
  });
});

describe('looks and being first', () => {
  it('no look is best for everybody', () => {
    const total = (design: PhoneDesign, group: (typeof buyers)[number]['id']) =>
      Math.round(looksFor(design, group).reduce((t, l) => t + l.effect, 0) * 10);
    const wins = new Set<string>();
    for (const design of phones) {
      const all = buyers.map(({ id }) => total(design, id));
      for (const n of all) expect([0, 1, 2, 3, 4]).toContain(n);
      if (Math.max(...all) - Math.min(...all) >= 1)
        wins.add(buyers[all.indexOf(Math.max(...all))]!.id);
    }
    expect(wins.size).toBe(5);
    // Loud plastic is for students, and leather or metal for an office.
    const poppy = template(2007, 'entry');
    expect(total(poppy, 'students')).toBeGreaterThan(total(poppy, 'business'));
    const metal = template(2013, 'top');
    expect(total(metal, 'business')).toBeGreaterThan(total(metal, 'students'));
  });

  it('an ordinary phone is seldom first with anything', () => {
    const first = (year: number, klass: (typeof klasses)[number]) => {
      const { lines } = verdictOn(reviewed(template(year, klass))).parts.design;
      return lines.some((l) => /Nobody else|next best|in the shop/.test(l.text));
    };
    const share = (klass: (typeof klasses)[number]) =>
      YEARS.filter((year) => first(year, klass)).length / YEARS.length;
    expect(share('entry')).toBeLessThan(0.35);
    expect(share('top')).toBeGreaterThan(0.6);
  });
});

it('a cure helps, on the bench it names, for a price that is said', () => {
  let cures = 0;
  for (const design of phones.slice(0, 60)) {
    const cure = cureFor(design, design.aim, 'camera');
    if (!cure) continue;
    cures++;
    expect(cure.gain).toBeGreaterThanOrEqual(0.05);
    expect(cure.what).toMatch(/^[A-Z]/);
    expect(cure.place.at).toBe('lab');
  }
  expect(cures).toBeGreaterThan(20);
  const cure = cureFor(middle(2007), 'everyday', 'camera')!;
  expect(cure.what).toMatch(/autofocus/);
  expect(cure.cost).toBeGreaterThan(0);
}, 30_000);

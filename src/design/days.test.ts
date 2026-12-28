import { describe, expect, it } from 'vitest';
import { byArrival, type Day, isNew, isOut, type Shelves } from './days';
import { figures } from './engineering';
import { partsOf } from './engineering/problems/rules';
import { bandOf, type DialId, lessIsBetter } from './market';
import { rivals } from './presets';
import { lastChange, parts } from './shelves';
import { rivalsOn } from './shops';
import { stations } from './stations';
import { klasses, presetsFor, template } from './templates';
import type { PhoneDesign } from './types';
import { factsOf, stopsOf } from './worked';
import { FIRST_YEAR, LAST_YEAR, YEARS } from './years';

const MONTHS = Array.from({ length: 12 }, (_, i) => `${String(i + 1).padStart(2, '0')}-01`);
const all = [...parts.values()];
/** Parts of a phone that are still to come on the day it is drawn from. */
const stillToCome = (d: PhoneDesign) =>
  partsOf(factsOf(d))
    .filter(({ part }) => !isOut(part, d))
    .map(({ name }) => name);
const titles = (d: PhoneDesign) => stopsOf(d).map((p) => `${p.title}: ${p.detail}`);

describe('a day', () => {
  const may = { year: 2010, on: '05-20', key: 'lenses/x' };
  it('is what decides whether something is out', () => {
    expect(isOut(may, { year: 2010, day: '05-19' })).toBe(false);
    expect(isOut(may, { year: 2010, day: '05-20' })).toBe(true);
    expect(isOut(may, { year: 2011, day: '01-01' })).toBe(true);
    expect(isOut(may, { year: 2009 })).toBe(false);
    // Without a day the whole year is open, and what has no day is there on 1 January.
    expect(isOut(may, { year: 2010 })).toBe(true);
    expect(isOut({ year: 2010 }, { year: 2010, day: '01-01' })).toBe(true);
  });
  it('does not matter for what a company has of its own', () => {
    expect(isOut(may, { year: 2008, day: '03-01', own: ['lenses/x'] })).toBe(true);
    expect(isOut(may, { year: 2008, day: '03-01', own: ['frames/x'] })).toBe(false);
  });
  it('leaves a phone from before the game what lay there when it began', () => {
    expect(isOut({ year: 2007 }, { year: 2005, day: '09-01' })).toBe(true);
    expect(isOut({ year: 2007, on: '04-30' }, { year: 2006, day: '12-01' })).toBe(false);
  });
  it('keeps something new for a year, and what the game began with not at all', () => {
    expect(isNew(may, { year: 2010, day: '06-01' })).toBe(true);
    expect(isNew(may, { year: 2011, day: '05-19' })).toBe(true);
    expect(isNew(may, { year: 2011, day: '05-20' })).toBe(false);
    expect(isNew(may, { year: 2010 })).toBe(true);
    expect(isNew(may, { year: 2011 })).toBe(false);
    expect(isNew({ year: FIRST_YEAR }, { year: FIRST_YEAR })).toBe(false);
  });
});

describe('every part', () => {
  it('has a name of its own and arrives on a real day', () => {
    expect(all.length).toBeGreaterThan(500);
    for (const { key, year, on } of all) {
      expect(key).toMatch(/^[a-zA-Z]+\/[\w.]+$/);
      expect(YEARS, key).toContain(year);
      if (on === undefined) continue;
      const date = new Date(`${year}-${on}T00:00:00Z`);
      expect(date.toISOString().slice(5, 10), key).toBe(on);
    }
  });
  it('comes on its own day, and not all of them on the first of the year', () => {
    for (const year of YEARS.slice(1)) {
      const came = all.filter((p) => p.year === year);
      const late = came.filter((p) => p.on && p.on !== '01-01');
      expect(late.length, `${year}`).toBeGreaterThanOrEqual(came.length * 0.9);
    }
  });
});

describe('the shelves', () => {
  it('stay as they are from one arrival to the next', () => {
    for (const year of [2007, 2015, 2026])
      for (const day of ['01-01', '02-28', '09-14', '12-31']) {
        const last = lastChange(year, day);
        expect(last <= day).toBe(true);
        const there = (on: Day) => all.filter((p) => isOut(p, { year, day: on })).length;
        expect(there(last)).toBe(there(day));
      }
  });
});

describe.each(YEARS)('on the first of every month of %i', (year) => {
  const phones = MONTHS.flatMap((day) => klasses.map((klass) => template(year, klass, day)));

  it('all classes can be built from what is out', () => {
    for (const phone of phones) {
      expect(titles(phone), phone.id).toEqual([]);
      expect(stillToCome(phone), phone.id).toEqual([]);
    }
  });
  it('no ready-made answer and no remedy hands out what is still to come', () => {
    for (const phone of new Set(phones))
      for (const { id } of stations)
        for (const { name, apply } of presetsFor(id, phone)) {
          const made = apply(phone);
          const at = `${phone.id}, ${id}: ${name}`;
          expect(titles(made), at).toEqual([]);
          expect(stillToCome(made), at).toEqual([]);
          for (const { title, fix } of figures(made).problems)
            if (fix) expect(stillToCome(fix.apply(made)), `${at}, ${title}`).toEqual([]);
        }
  });
  it('phones of two makers are in the shops', () => {
    for (const day of MONTHS) {
      const makers = new Set(rivalsOn({ year, day }).map((r) => r.company.name));
      expect(makers.size, day).toBeGreaterThanOrEqual(2);
    }
  });
});

const DIALS: DialId[] = [
  'width',
  'height',
  'thickness',
  'resolution',
  'refresh',
  'brightness',
  'borders',
  'ram',
  'storage',
  'battery',
  'charge',
  'wireless',
];
/** Every day on which a part arrives, a phone comes out or one leaves the shops. */
const days = (year: number): Shelves[] => {
  const rivalDays = rivals.flatMap(({ design: { day } }) => day ?? []);
  const arrivals = all.filter((p) => p.year === year).map((p) => p.on ?? '01-01');
  return [...new Set(['01-01', ...arrivals, ...rivalDays, '12-31'])]
    .toSorted()
    .map((day) => ({ year, day }));
};

describe('from day to day', () => {
  it('two makers are always on sale', () => {
    for (const year of YEARS)
      for (const shop of days(year)) {
        const makers = new Set(rivalsOn(shop).map((r) => r.company.name));
        expect(makers.size, `${year}-${shop.day}`).toBeGreaterThanOrEqual(2);
      }
  });
  it.each(DIALS)('no class of phone falls back on the dial for %s', (dial) => {
    // A new material may ask for a hair more room: leather, in the summer of 2008.
    const ahead = (now: number, before: number) =>
      lessIsBetter(dial) ? now <= before + 0.31 : now >= before;
    for (const year of YEARS)
      days(year).reduce(
        (before, shop) => {
          const now = bandOf(dial, shop);
          for (const klass of klasses)
            expect(
              ahead(now[klass], before[klass]),
              `${year}-${shop.day} ${klass}: ${before[klass]} to ${now[klass]}`,
            ).toBe(true);
          return now;
        },
        bandOf(dial, { year, day: '01-01' }),
      );
  });
});

it('ends in what the whole year has', () => {
  for (const year of [2008, 2016, LAST_YEAR]) {
    const { id: _, day: _day, ...late } = template(year, 'top', '12-31');
    const { id: _id, ...whole } = template(year, 'top');
    expect({ ...late, createdAt: 0, updatedAt: 0 }).toEqual({
      ...whole,
      createdAt: 0,
      updatedAt: 0,
    });
  }
});

it('sorts by day and not only by year', () => {
  const sorted = all.toSorted(byArrival);
  const written = sorted.map(({ year, on = '01-01' }) => `${year}-${on}`);
  expect(written).toEqual(written.toSorted());
});

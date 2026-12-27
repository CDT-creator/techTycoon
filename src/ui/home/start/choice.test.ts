import { describe, expect, it } from 'vitest';
import { figures } from '../../../design/engineering';
import { starters } from '../../../design/presets';
import { LAST_YEAR, YEARS } from '../../../design/years';
import {
  agedIn,
  type Choice,
  classes,
  movedTo,
  nameOf,
  originOf,
  phoneOf,
  readyIn,
} from './choice';

const nightjar = starters.find((d) => d.name === 'Nightjar')!;
const choice = (over: Partial<Choice>): Choice => ({
  way: 'fresh',
  year: 2012,
  klass: 'middle',
  ready: nightjar,
  ...over,
});

describe('a phone by class', () => {
  it.each(YEARS)('is of the year on the dial and can be built, in %s', (year) => {
    for (const { id } of classes) {
      const phone = phoneOf(choice({ year, klass: id }));
      expect(phone.year).toBe(year);
      expect(figures(phone).problems.filter((p) => p.level === 'stop')).toEqual([]);
    }
  });

  it('is aimed by its class until the player says who it is for', () => {
    expect(phoneOf(choice({ klass: 'entry' })).aim).toBe('students');
    expect(phoneOf(choice({ klass: 'entry', aim: 'business' })).aim).toBe('business');
  });
});

it('says where a phone came from', () => {
  expect(originOf(choice({}))).toBe('Middle-class parts of 2012.');
  expect(originOf(choice({ aim: 'power' }))).toBe('Middle-class parts of 2012, for power users.');
  expect(originOf(choice({ way: 'ready' }))).toBe('A finished design of 2019.');
  expect(originOf(choice({ way: 'yours', yours: nightjar }))).toBe('Nightjar taken to 2012.');
});

describe('a phone of your own', () => {
  it('goes forward unchanged and back with older parts', () => {
    expect(movedTo(nightjar, 2024)).toEqual({ ...nightjar, year: 2024 });
    const older = movedTo(nightjar, 2010);
    expect(older.year).toBe(2010);
    expect(older.inside.chip).not.toBe(nightjar.inside.chip);
    expect(figures(older).problems.filter((p) => p.level === 'stop')).toEqual([]);
  });

  it('says what has aged, the oldest first', () => {
    expect(agedIn(nightjar, nightjar.year - 5)).toEqual([]);
    const aged = agedIn(nightjar, LAST_YEAR).map((a) => a.years);
    expect(aged.length).toBeGreaterThan(2);
    expect(aged).toEqual(aged.toSorted((a, b) => b - a));
  });

  it('gets the next name in the line', () => {
    const own = [
      { ...nightjar, name: 'Model One' },
      { ...nightjar, name: 'Nightjar' },
    ];
    expect(nameOf(choice({}), own)).toBe('Model Two');
    expect(nameOf(choice({ way: 'yours', yours: own[0] }), own)).toBe('Model Two');
    expect(nameOf(choice({ way: 'yours', yours: own[1] }), own)).toBe('Nightjar 2');
    expect(nameOf(choice({ way: 'ready' }), [])).toBe('Nightjar');
  });
});

it('finds the finished design nearest to a year', () => {
  for (const d of starters) expect(readyIn(d.year, d)).toBe(d);
  // Two of 2023: the one in hand stays.
  const [first, second] = starters.filter((d) => d.year === 2023);
  expect(readyIn(2023, second!)).toBe(second);
  expect(readyIn(2023, starters[0]!)).toBe(first);
  expect(readyIn(2010, starters.at(-1)!).year).toBe(2009);
});

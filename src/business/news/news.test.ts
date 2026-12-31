import { describe, expect, it } from 'vitest';
import { FIRST_DAY, isOut } from '../../design/days';
import { parts } from '../../design/shelves';
import { stations } from '../../design/stations';
import type { PhoneDesign } from '../../design/types';
import { FIRST_YEAR, LAST_YEAR, YEARS } from '../../design/years';
import { advance, waitingFor } from '../advance';
import { seenNow } from '../testing/play';
import { shelvesToday } from '../calendar';
import { opened } from '../open';
import { repairBusiness } from '../repair';
import type { Business, Happening } from '../types';
import {
  arrivalOf,
  arrivalsIn,
  billOf,
  cardsIn,
  cardsSoFar,
  headlineKeys,
  headlineOf,
  newsOf,
  newSoFar,
  newsOn,
  shiftsOf,
} from '.';

const HYPE = /!|amazing|awesome|revolution|game.?chang|unleash|seamless|world.?first/i;

describe('arrivals', () => {
  it('are everything the catalogue has, each of them once', () => {
    const keys = YEARS.flatMap(arrivalsIn).map((a) => a.key);
    expect(new Set(keys).size).toBe(keys.length);
    const late = [...parts.values()].filter((p) => p.year > FIRST_YEAR || p.on !== undefined);
    for (const { key } of late) expect(keys, key).toContain(key);
  });
  it('have words, and a place in the lab or beside it', () => {
    for (const a of YEARS.flatMap(arrivalsIn)) {
      expect(a.label).toMatch(/^[A-Z]/);
      expect(a.blurb, a.key).toMatch(/\.$/);
      if (a.place?.at === 'lab') expect(stations.map((s) => s.id)).toContain(a.place.bench);
      expect(!a.place, a.key).toBe(a.kind === 'rivals');
    }
  });
  it('are found by their key, in their own year', () => {
    expect(arrivalOf('unlock/home', 2013)).toMatchObject({ on: '09-20', headline: true });
    expect(arrivalOf('unlock/home', 2014)).toBeUndefined();
    expect(arrivalOf('rivals/rival-keep', 2008)!.name).toBe('Castellan Keep');
    expect(arrivalOf('selwick/2', 2008)!.on).toBe('09-02');
  });
  it('can be asked for up to today, and never beyond', () => {
    const today = { year: 2013, day: '06-30' };
    const so = newSoFar(today);
    expect(so.length).toBeGreaterThan(5);
    expect(so.every((a) => isOut(a, today))).toBe(true);
    expect(so.map((a) => a.on)).toEqual(
      so
        .map((a) => a.on)
        .toSorted()
        .reverse(),
    );
    expect(newSoFar({ year: 2013, day: '12-31' })).toHaveLength(arrivalsIn(2013).length);
    // What was there on the first morning did not come.
    expect(newSoFar({ year: FIRST_YEAR, day: FIRST_DAY })).toEqual([]);
  });
});

describe('real firsts', () => {
  it('are three a year at most, one a day, and each is a real part', () => {
    for (const key of headlineKeys) expect(parts.has(key), key).toBe(true);
    for (const year of YEARS) {
      const days = arrivalsIn(year)
        .filter((a) => a.headline)
        .map((a) => a.on);
      expect(days.length, `${year}`).toBeGreaterThanOrEqual(1);
      expect(days.length, `${year}`).toBeLessThanOrEqual(3);
      expect(new Set(days).size, `${year}`).toBe(days.length);
    }
  });
  it('say that they are the first only where no earlier phone is known', () => {
    // Paper 14 lists these four among the real firsts. Others only made a thing known.
    expect(headlineKeys.filter((key) => /\bthe first\b/i.test(headlineOf(key)!.text))).toEqual([
      'chips/anvil2',
      'modems/4gFirst',
      'modems/5gFirst',
      'chips/anvil11',
    ]);
  });
  it('are told dryly', () => {
    for (const key of headlineKeys) {
      const { title, text } = headlineOf(key)!;
      expect(title, key).toMatch(/^[A-Z][^.]{3,30}$/);
      expect(text, key).toMatch(/^[A-Z].*\.$/);
      expect(text.length, key).toBeLessThanOrEqual(160);
      expect(`${title} ${text}`, key).not.toMatch(HYPE);
    }
  });
});

describe('quiet cards', () => {
  it('hold everything else, two a month at most, on the day the last of it came', () => {
    for (const year of YEARS) {
      const cards = cardsIn(year);
      const told = cards.flatMap((c) => c.arrivals.map((a) => a.key));
      const quiet = arrivalsIn(year).filter((a) => !a.headline);
      expect(told.toSorted()).toEqual(quiet.map((a) => a.key).toSorted());
      const months = cards.map((c) => c.on.slice(0, 2));
      for (const month of months)
        expect(months.filter((m) => m === month).length, `${year}-${month}`).toBeLessThanOrEqual(2);
      expect(new Set(cards.map((c) => c.on)).size).toBe(cards.length);
      for (const { on, arrivals } of cards) {
        expect(arrivals.some((a) => a.on === on)).toBe(true);
        expect(arrivals.every((a) => a.on <= on && a.on.slice(0, 2) === on.slice(0, 2))).toBe(true);
      }
    }
  });
  it('can be read again until the year is over', () => {
    const [latest, ...before] = cardsSoFar({ year: 2010, day: '07-01' });
    expect(latest!.on <= '07-01').toBe(true);
    expect(before.every((c) => c.on < latest!.on)).toBe(true);
  });
});

describe('the page of 1 January', () => {
  it('tells how the ordinary phone moved, once there is a year before', () => {
    expect(shiftsOf(FIRST_YEAR)).toEqual([]);
    for (const year of YEARS.slice(1)) {
      const shifts = shiftsOf(year);
      expect(shifts.length, `${year}`).toBeGreaterThan(0);
      for (const { was, now } of shifts) expect(was).not.toBe(now);
    }
  });
  it('says what buyers want and how many they are', () => {
    for (const year of YEARS) {
      const { moods, people } = newsOf(year);
      expect(people).toBeGreaterThan(900_000);
      expect(moods).toHaveLength(5);
    }
  });
  it('says what last year’s phone costs now, and why where something is scarce', () => {
    expect(billOf(FIRST_YEAR)).toBeNull();
    for (const year of YEARS.slice(1)) {
      const { was, now, lines, notes } = billOf(year)!;
      expect(lines.length).toBeGreaterThan(1);
      for (const line of lines) expect(line.was).not.toBe(line.now);
      if (year < 2025) expect(now, `${year}`).toBeLessThan(was);
      expect(notes.length > 0).toBe(year >= 2025);
    }
  });
});

/** Lives through some days and writes down what the shops brought. */
function live(from: Business, days: number, reload = 0, designs: PhoneDesign[] = []) {
  let business = from;
  const told: Happening[] = [];
  for (let day = 0; day < days;) {
    if (reload && day % reload === 0)
      business = repairBusiness(JSON.parse(JSON.stringify(business)), designs)!;
    if (waitingFor(business)?.for === 'eyes') {
      business = seenNow(business);
      continue;
    }
    const next = advance(business, designs);
    business = next.business;
    told.push(...next.happenings);
    day++;
  }
  return { business, told };
}
const keysOf = (told: Happening[]) =>
  told.flatMap((h) => (h.kind === 'first' ? [h.part] : h.kind === 'arrivals' ? h.parts : []));

describe('a company that lives through it', () => {
  // It earns nothing, so give it enough to pay its rent for ever.
  const rich = (year: number): Business => {
    const business = opened(year, 3);
    return { ...business, money: { ...business.money, cash: 1e12 } };
  };
  it('is told everything once, on its day, also when it is saved and opened again', () => {
    const all = YEARS.flatMap(arrivalsIn).map((a) => a.key);
    const plain = live(rich(FIRST_YEAR), 366 * 21);
    expect(keysOf(plain.told).toSorted()).toEqual(all.toSorted());
    const reopened = live(rich(2018), 366 * 2, 5);
    const two = [2018, 2019].flatMap(arrivalsIn).map((a) => a.key);
    expect(keysOf(reopened.told).toSorted()).toEqual(expect.arrayContaining(two.toSorted()));
    expect(new Set(keysOf(reopened.told)).size).toBe(keysOf(reopened.told).length);
  });
  it('is told the same at 4x, where days pass four at a time and one of them may stop the clock', () => {
    const slow = live(rich(2013), 365);
    let business: Business = { ...rich(2013), speed: 4 };
    const told: Happening[] = [];
    while (business.day < 365) {
      for (let i = 0; i < 4 && business.day < 365; i++) {
        const next = advance(business, []);
        business = next.business;
        told.push(...next.happenings);
      }
      // The player looks up only after all four.
      while (waitingFor(business)?.for === 'eyes') business = seenNow(business);
    }
    expect(told).toEqual(slow.told);
  });
  it('stops for a real first and for nothing smaller', () => {
    const { told } = live(rich(2019), 365);
    expect(told.filter((h) => h.kind === 'first').every((h) => h.stops)).toBe(true);
    expect(told.filter((h) => h.kind === 'first')).toHaveLength(3);
    const cards = told.filter((h) => h.kind === 'arrivals');
    expect(cards.length).toBeGreaterThan(10);
    expect(cards.length).toBeLessThanOrEqual(24);
    expect(cards.some((h) => h.stops)).toBe(false);
  });
  it('hears of nothing after the last year', () => {
    const { business, told } = live(rich(LAST_YEAR), 800);
    expect(shelvesToday(business)).toEqual({ year: LAST_YEAR, day: '12-31' });
    const late = live(business, 400).told;
    expect(keysOf(told).length).toBeGreaterThan(0);
    expect(keysOf(late)).toEqual([]);
  });
  it('waits at the page until it has been looked at', () => {
    let business = rich(2013);
    while (!waitingFor(business)) business = advance(business, []).business;
    expect(shelvesToday(business)).toEqual({ year: 2013, day: '07-26' });
    expect(waitingFor(business)).toEqual({
      for: 'eyes',
      showing: { kind: 'first', part: 'lenses/wide41' },
    });
    expect(newsOn(shelvesToday(business)).firsts.map((a) => a.key)).toEqual(['lenses/wide41']);
    const reopened = repairBusiness(JSON.parse(JSON.stringify(business)), []);
    expect(reopened!.showing).toEqual(business.showing);
    const same = advance(business, []);
    expect(same.business).toBe(business);
    expect(waitingFor(seenNow(business))).toBeNull();
  });
});

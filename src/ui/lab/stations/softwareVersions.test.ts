import { describe, expect, it } from 'vitest';
import { versionOf } from '../../../design/selwick';
import { YEARS } from '../../../design/years';
import { isWritten, lookOf, looks, stillInUse, upkeepOf, versionIn } from './softwareVersions';

describe('Selwick', () => {
  it('has a new version with its own news in every year of the game', () => {
    expect(versionOf(2007)).toBe(1);
    expect(YEARS.every(isWritten)).toBe(true);
    expect(isWritten(YEARS.at(-1)! + 1)).toBe(false);
    expect(new Set(YEARS.map((y) => versionIn(y).title)).size).toBe(YEARS.length);
  });
  it('wears the look of its time', () => {
    const names = [2007, 2012, 2013, 2019, 2026].map((y) => looks[lookOf(y)]!.name);
    expect(names).toEqual(['Glass', 'Glass', 'Flat', 'Cards', 'Bold']);
  });
});

describe('a promise', () => {
  it('leaves about half the owners after two years', () => {
    expect(stillInUse(2)).toBeCloseTo(0.48, 1);
  });
  it('costs less for each further year, because owners move on', () => {
    const yearly = [1, 2, 3, 4].map((n) => upkeepOf(n, 1000) - upkeepOf(n - 1, 1000));
    expect(yearly[0]).toBeGreaterThan(900);
    expect(yearly).toEqual(yearly.toSorted((a, b) => b - a));
  });
});

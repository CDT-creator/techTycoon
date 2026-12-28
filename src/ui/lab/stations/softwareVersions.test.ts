import { describe, expect, it } from 'vitest';
import { versionOf } from '../../../design/selwick';
import { versionIn } from '../../../design/versions';
import { YEARS } from '../../../design/years';
import { stillInUse, upkeepOf } from './softwareVersions';

describe('Selwick', () => {
  it('has a new version with its own news in every year of the game', () => {
    expect(versionOf({ year: 2007 })).toBe(1);
    expect(new Set(YEARS.map((y) => versionIn({ year: y }).title)).size).toBe(YEARS.length);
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

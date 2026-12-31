import { describe, expect, it } from 'vitest';
import { shelvesToday, waitsFor } from '../../business';
import { opened } from '../../business/open';
import { starters } from '../../design/presets';
import { template } from '../../design/templates';
import { readyFor, shelvesOf } from './shelf';

const company = (year: number, day = 0) => ({ ...opened(year, 1), day });

describe('what a phone in the lab may start from', () => {
  it('is only what could be built today, for an ordinary phone on any day', () => {
    for (let year = 2007; year <= 2026; year++)
      for (const day of [0, 100, 250]) {
        const business = company(year, day);
        const today = shelvesToday(business);
        const phone = template(year, 'middle', today.day);
        expect(shelvesOf(phone, business)).toEqual(today);
        for (const ready of readyFor(phone, business)) {
          expect(waitsFor(ready, business), `${ready.name} in ${year}`).toEqual([]);
          expect(ready).toMatchObject(today);
        }
      }
  });

  it('is everything for a concept, and before there is a calendar', () => {
    const business = company(2010);
    const concept = template(2016, 'top');
    expect(shelvesOf(concept, business)).toBeNull();
    expect(readyFor(concept, business)).toBe(starters);
    expect(readyFor(template(2010, 'middle'))).toBe(starters);
  });
});

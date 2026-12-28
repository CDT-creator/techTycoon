import { describe, expect, it } from 'vitest';
import { stations } from '../../../design/stations';
import { template } from '../../../design/templates';
import { YEARS } from '../../../design/years';
import { pageOf, pagesOf, stationViews } from '.';
import { hasChoice, offered } from './offers';

const idsIn = (id: (typeof stations)[number]['id'], year: number) =>
  pagesOf(id, template(year, 'middle')).map((p) => p.id);

describe('the pages of a year', () => {
  it('are never none, and only ever become more', () => {
    for (const { id } of stations)
      YEARS.reduce((before, year) => {
        const now = idsIn(id, year);
        expect(now.length, `${id} ${year}`).toBeGreaterThan(0);
        for (const page of before) expect(now, `${id} ${year}`).toContain(page);
        return now;
      }, [] as string[]);
  });
  it('leave out in 2007 what has one answer, and have everything in the end', () => {
    expect(idsIn('features', 2007)).toEqual(['sound', 'keys', 'extras']);
    expect(idsIn('optics', 2007)).toEqual(['lenses', 'housing', 'front', 'test']);
    expect(idsIn('power', 2007)).toEqual(['battery', 'charging']);
    expect(idsIn('software', 2007)).toEqual(['promise']);
    for (const { id } of stations)
      expect(idsIn(id, YEARS.at(-1)!)).toEqual(stationViews[id].pages.map((p) => p.id));
  });
  it('open the neighbour in place of one that is not there', () => {
    const left = { depth: {}, page: { optics: 'layout', features: 'water' } };
    const phone = template(2007, 'middle');
    expect(pageOf('optics', phone, left).id).toBe('housing');
    expect(pageOf('features', phone, left).id).toBe('extras');
    expect(pageOf('optics', template(2020, 'middle'), left).id).toBe('layout');
  });
  it('name a neighbour that is always there', () => {
    for (const { pages } of Object.values(stationViews))
      for (const { open } of pages)
        if (open) expect(pages.find((p) => p.id === open.else)?.open, open.else).toBeUndefined();
  });
});

describe('what a phone can have', () => {
  const list = [
    { id: 'old', year: 2007 },
    { id: 'new', year: 2015 },
  ];
  it('is what its year sells, and what is in it', () => {
    expect(offered(list, { year: 2010 }, 'old').map((o) => o.id)).toEqual(['old']);
    expect(offered(list, { year: 2010 }, 'new').map((o) => o.id)).toEqual(['old', 'new']);
    expect(hasChoice(list, { year: 2010 }, 'old')).toBe(false);
    expect(hasChoice(list, { year: 2015 }, 'old')).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';
import { catalog, type ChoiceGroup, choices } from '../../design/catalog';
import type { Amount, Option } from '../../design/catalog/types';
import { figures, limits } from '../../design/engineering';
import type { PhoneDesign } from '../../design/types';
import { blankPhone, YEARS } from './blank';
import { arrivals, eraOf, eras, insideNews } from './years';

const partsOf = (d: PhoneDesign): [string, Option[]][] => [
  [d.frame.material, catalog.frames],
  [d.back.material, catalog.backs],
  [d.display.panel, catalog.panels],
  [d.display.resolution, catalog.resolutions],
  [d.display.glass, catalog.glasses],
  [d.front.selfie, catalog.selfies],
  [d.inside.chip, catalog.chips],
  [d.inside.cooling, catalog.coolings],
  [d.inside.modem, catalog.modems],
  [d.box.stock, catalog.stocks],
  ...d.camera.lenses.map((id): [string, Option[]] => [id, catalog.lenses]),
  ...d.box.contents.map((id): [string, Option[]] => [id, catalog.boxItems]),
];
const choicesOf = (d: PhoneDesign): Partial<Record<ChoiceGroup, string>> => ({
  profile: d.body.profile,
  cutout: d.display.cutout,
  frontButton: d.front.button,
  arrangement: d.camera.arrangement,
  housing: d.camera.housing,
  flash: d.camera.flash,
  port: d.details.port,
  grille: d.details.grille,
  sideKey: d.details.sideKey,
  unlock: d.inside.unlock,
  speakers: d.inside.speakers,
  haptics: d.inside.haptics,
  water: d.inside.water,
  boxStyle: d.box.style,
});

describe('the words for a day', () => {
  it('wait for the parts they speak of, and say until then how phones were last year', () => {
    expect(eraOf({ year: 2009, day: '06-05' })).toBe(eras[2008]);
    expect(eraOf({ year: 2009, day: '06-06' })).toBe(eras[2009]);
    expect(eraOf({ year: 2009 })).toBe(eras[2009]);
    expect(eraOf({ year: 2007, day: '01-01' })).toBe(eras[2007]);
    expect(eraOf({ year: 2006 })).toBe(eras[2007]);
  });
  it('are all true by the end of their year', () => {
    for (const year of YEARS) expect(eraOf({ year, day: '12-31' }), `${year}`).toBe(eras[year]);
  });
});

describe.each(YEARS)('%s', (year) => {
  const blank = blankPhone(year);

  it('has a blank phone made of parts that were on sale', () => {
    expect(blank.year).toBe(year);
    for (const [id, list] of partsOf(blank))
      expect(list.find((o) => o.id === id)?.year, id).toBeLessThanOrEqual(year);
    for (const [group, id] of Object.entries(choicesOf(blank)))
      expect(
        choices[group as ChoiceGroup].find((o) => o.id === id)?.year,
        `${group} ${id}`,
      ).toBeLessThanOrEqual(year);
    const offered = (list: Amount[], value: number) =>
      list.some((a) => a.value === value && a.year <= year);
    expect(offered(catalog.ram, blank.inside.ram)).toBe(true);
    expect(offered(catalog.storage, blank.inside.storage)).toBe(true);
    expect(offered(catalog.charge, blank.inside.charge)).toBe(true);
    expect(offered(catalog.wireless, blank.inside.wireless)).toBe(true);
    expect(offered(catalog.refresh, blank.display.refresh)).toBe(true);
  });

  it('can build that phone without complaints', () => {
    const serious = figures(blank).problems.filter((p) => p.level !== 'tip');
    expect(serious.map((p) => p.title)).toEqual([]);
    for (const key of ['width', 'height', 'thickness', 'radius'] as const) {
      expect(blank.body[key]).toBeGreaterThanOrEqual(limits[key].min);
      expect(blank.body[key]).toBeLessThanOrEqual(limits[key].max);
    }
  });

  it('says what it was like and shows what was new', () => {
    expect(eras[year]!.text.length).toBeLessThan(110);
    const news = arrivals({ year });
    expect(news.length).toBeGreaterThan(0);
    expect(new Set(news.map((n) => n.id)).size).toBe(news.length);
    expect(insideNews({ year }).some((line) => line.label === 'Chips')).toBe(true);
  });
});

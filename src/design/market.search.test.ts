import { describe, expect, it } from 'vitest';
import { buyers, fitOf, marketOf } from './buyers';
import { catalog, choices, type ChoiceGroup } from './catalog';
import type { Chip, Lens } from './catalog/types';
import { type Figures, figures, measure, type ScoreId } from './engineering';
import { mostSupport } from './selwick';
import { klasses, template } from './templates';
import type { BuyerId, PhoneDesign } from './types';
import { YEARS } from './years';

/** Milliseconds for the tests that build thousands of phones, in case the machine is busy. */
const SLOW = 90_000;

type Part = 'body' | 'frame' | 'back' | 'display' | 'front' | 'camera' | 'details' | 'inside';
type Change = (d: PhoneDesign) => PhoneDesign;
const set =
  <K extends Part>(part: K, over: Partial<PhoneDesign[K]>): Change =>
  (d) => ({ ...d, [part]: { ...d[part], ...over } });
const each =
  (...changes: Change[]): Change =>
  (d) =>
    changes.reduce((done, change) => change(done), d);

const exact = (f: Figures, id: BuyerId, year: number) => {
  const scores = Object.fromEntries(
    Object.entries(f.scores).map(([score, { value }]) => [score, value]),
  ) as Record<ScoreId, number>;
  return fitOf(scores, id, year, f.tastes[id]).exact;
};
const stopped = (f: Figures) => f.problems.some((p) => p.level === 'stop');

/** The body grows until the parts fit, the way the remedies do it. */
const fitting: Change = (d) => {
  const reach = measure(d).lensReach - d.body.thickness;
  const raised =
    reach > d.camera.bump
      ? set('camera', { bump: Math.min(4.6, Math.ceil(reach * 10) / 10) })(d)
      : d;
  const { thinnest } = figures(raised);
  return thinnest > raised.body.thickness ? set('body', { thickness: thinnest })(raised) : raised;
};
const withChip =
  (chip: Chip): Change =>
  (d) =>
    set('inside', { chip: chip.id, ram: Math.min(d.inside.ram, chip.maxRam) })(d);
const withMain =
  (lens: Lens): Change =>
  (d) =>
    set('camera', { lenses: [lens.id, ...d.camera.lenses.slice(1)] })(d);
const made =
  (part: 'frame' | 'back') =>
  (id: string): Change =>
  (d) => {
    const { finishes, radio } = catalog[part === 'frame' ? 'frames' : 'backs'].find(
      (m) => m.id === id,
    )!;
    const finish = finishes.includes('matte') ? 'matte' : finishes[0]!;
    const lines =
      part === 'frame' ? set('details', { antennaLines: radio < 0.5 }) : (p: PhoneDesign) => p;
    const pad =
      part === 'back' && radio < 0.5 ? set('inside', { wireless: 0 }) : (p: PhoneDesign) => p;
    return each(set(part, { material: id, finish }), lines, pad)(d);
  };

/** Every part on sale in a year as a change to a phone, one family after the other. */
function shelf(year: number): Record<string, { id: string; change: Change }[]> {
  const on = <T extends { year: number }>(list: T[]) => list.filter((o) => o.year <= year);
  const parts = <T extends { id: string; year: number }>(list: T[], change: (o: T) => Change) =>
    on(list).map((o) => ({ id: o.id, change: change(o) }));
  const words = (group: ChoiceGroup, change: (id: string) => Change) =>
    parts(choices[group], (o) => change(o.id));
  return {
    chip: parts(catalog.chips, withChip),
    main: parts(
      catalog.lenses.filter((l) => l.type === 'wide'),
      withMain,
    ),
    panel: parts(
      catalog.panels,
      (p) => (d) =>
        set('display', {
          panel: p.id,
          brightness: Math.min(d.display.brightness, p.maxBrightness),
          refresh: Math.min(d.display.refresh, p.maxRefresh),
        })(d),
    ),
    resolution: parts(catalog.resolutions, (r) => set('display', { resolution: r.id })),
    glass: parts(catalog.glasses, (g) => set('display', { glass: g.id })),
    frame: parts(catalog.frames, (m) => made('frame')(m.id)),
    back: parts(catalog.backs, (m) => made('back')(m.id)),
    cooling: parts(catalog.coolings, (c) => set('inside', { cooling: c.id })),
    modem: parts(catalog.modems, (m) => set('inside', { modem: m.id })),
    selfie: parts(catalog.selfies, (s) => set('front', { selfie: s.id })),
    speakers: words('speakers', (id) => set('inside', { speakers: id as 'mono' })),
    water: words('water', (id) => set('inside', { water: id as 'none' })),
    haptics: words('haptics', (id) => set('inside', { haptics: id as 'none' })),
    port: words('port', (id) => set('details', { port: id as 'mini' })),
    sideKey: words('sideKey', (id) => set('details', { sideKey: id as 'none' })),
  };
}

/** Amounts that go up and down in steps. */
const steps = (year: number): Change[] => [
  ...[-600, -200, 200, 600].map(
    (by): Change =>
      (d) =>
        set('inside', { battery: Math.min(10_000, Math.max(500, d.inside.battery + by)) })(d),
  ),
  ...catalog.ram.filter((a) => a.year <= year).map((a) => set('inside', { ram: a.value })),
  ...catalog.storage.filter((a) => a.year <= year).map((a) => set('inside', { storage: a.value })),
  ...[1, 2, mostSupport(year)].map((support): Change => (d) => ({ ...d, software: { support } })),
  ...[true, false].map((headphone) => set('details', { headphone })),
];

/** What a phone usually sells for, as a multiple of what it costs to make. */
const MARKUP = 2;
/** The phone a clever maker ends up with for a group, at the middle of what it usually pays. */
function best(year: number, id: BuyerId): PhoneDesign {
  const [low, high] = marketOf(id, year).price;
  const worth = (d: PhoneDesign) => {
    const f = figures(d);
    const over = Math.max(0, (f.cost.total * MARKUP) / ((low + high) / 2) - 1);
    return exact(f, id, year) - over * 6 - f.cost.total * 2e-4 - (stopped(f) ? 5 : 0);
  };
  const changes = [
    ...Object.values(shelf(year)).flatMap((l) => l.map((o) => o.change)),
    ...steps(year),
  ];
  let d = template(year, 'middle');
  let value = worth(d);
  for (let round = 0; round < 6; round++) {
    const before = value;
    for (const change of changes) {
      const next = fitting(change(d));
      const now = worth(next);
      if (now > value + 1e-6) [d, value] = [next, now];
    }
    if (value === before) break;
  }
  return d;
}

describe('the best phone for each group', () => {
  it.each([2007, 2012, 2016, 2020, 2026])(
    'is not one recipe for all of them in %i',
    (year) => {
      const phones = new Map(buyers.map(({ id }) => [id, best(year, id)]));
      const recipes = [...phones.values()].map((d) => `${d.inside.chip} ${d.camera.lenses[0]}`);
      expect(new Set(recipes).size, recipes.join(', ')).toBeGreaterThanOrEqual(3);
      // Tom cannot have the quickest chip and the best camera of the year in one phone.
      const { chip } = measure(phones.get('everyday')!);
      const quickest = catalog.chips
        .filter((c) => c.year <= year)
        .reduce((a, b) => (b.single > a.single ? b : a));
      const { quality } = measure(phones.get('everyday')!).lenses[0]!;
      const sharpest = Math.max(
        ...catalog.lenses.filter((l) => l.type === 'wide' && l.year <= year).map((l) => l.quality),
      );
      expect(chip.id === quickest.id && quality === sharpest).toBe(false);
    },
    SLOW,
  );
});

describe('every part on the shelf', () => {
  /** Parts that need something the three class templates do not have, or that are honest about being a folly. */
  const ELSEWHERE = [
    'panel lcdFast',
    'panel lcdZones',
    'panel oledGaming',
    'glass paperGlass',
    'frame rubberised',
    'cooling fan',
    'modem 5gFirst',
    'resolution uhd',
    'port none',
  ];
  it(
    'is the best buy at its price for somebody, in some year',
    () => {
      const seen = new Set<string>();
      const wanted = new Set<string>(ELSEWHERE);
      for (const year of YEARS)
        for (const klass of klasses) {
          const phone = template(year, klass);
          for (const [family, list] of Object.entries(shelf(year))) {
            const rows = list.map(({ id, change }) => {
              const f = figures(fitting(change(phone)));
              seen.add(`${family} ${id}`);
              return { id, f, fits: buyers.map((b) => exact(f, b.id, year)) };
            });
            const possible = rows.filter((r) => !stopped(r.f));
            for (const r of possible)
              if (
                buyers.some((_, i) =>
                  possible.every(
                    (o) =>
                      o === r || o.f.cost.total > r.f.cost.total + 0.005 || o.fits[i]! < r.fits[i]!,
                  ),
                )
              )
                wanted.add(`${family} ${r.id}`);
          }
        }
      expect([...seen].filter((part) => !wanted.has(part))).toEqual([]);
    },
    SLOW,
  );
});

describe('the first job, for Northline', () => {
  /** A 3G phone for a network, with the lines of its brief. */
  const BRIEF = { hours: 5, cost: 105 };
  const sample = each(
    set('inside', { modem: '3g', chip: 'tern20', battery: 1200 }),
    set('display', { panel: 'lcdBasic', brightness: 250 }),
  )(template(2007, 'entry'));
  const met = (d: PhoneDesign) => {
    const f = figures(d);
    return !stopped(f) && f.battery.hours >= BRIEF.hours && f.cost.total <= BRIEF.cost;
  };

  it('has three answers, each enough by itself and none of them free', () => {
    const before = figures(sample);
    expect(met(sample)).toBe(false);
    const larger = fitting(set('inside', { battery: 1300 })(sample));
    const daylight = set('display', { panel: 'lcdDaylight' })(sample);
    const slower = set('inside', { chip: 'minnow1' })(sample);
    for (const answer of [larger, daylight, slower]) expect(met(answer)).toBe(true);
    expect(figures(larger).weight).toBeGreaterThan(before.weight);
    expect(larger.body.thickness).toBeGreaterThan(sample.body.thickness);
    expect(figures(daylight).scores.screen.value).toBeLessThan(before.scores.screen.value);
    expect(figures(slower).scores.speed.value).toBeLessThan(before.scores.speed.value);
  });
});

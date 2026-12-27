import { describe, expect, it } from 'vitest';
import { catalog, type ChoiceGroup, choices, shortageOf } from '../catalog';
import type { Amount, Option } from '../catalog/types';
import { type Figures, figures, limits, measure } from '../engineering';
import { stations } from '../stations';
import type { PhoneDesign } from '../types';
import { YEARS } from '../years';
import { klasses, presetsFor, template } from './index';

/** Milliseconds for the tests that try every preset on every phone, in case the machine is busy. */
const SLOW = 60_000;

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
  pattern: d.back.pattern,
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
  logoFinish: d.brand.finish,
  boxStyle: d.box.style,
});
const amountsOf = (d: PhoneDesign): [Amount[], number][] => [
  [catalog.ram, d.inside.ram],
  [catalog.storage, d.inside.storage],
  [catalog.charge, d.inside.charge],
  [catalog.wireless, d.inside.wireless],
  [catalog.refresh, d.display.refresh],
];

/** Everything in the design was on sale in its year. */
function expectOnSale(d: PhoneDesign, name: string) {
  for (const [id, list] of partsOf(d)) {
    const part = list.find((o) => o.id === id);
    expect(part?.year, `${id} in ${name}`).toBeLessThanOrEqual(d.year);
  }
  for (const [group, id] of Object.entries(choicesOf(d))) {
    const option = choices[group as ChoiceGroup].find((o) => o.id === id);
    expect(option?.year, `${group} ${id} in ${name}`).toBeLessThanOrEqual(d.year);
  }
  for (const [list, value] of amountsOf(d)) {
    const step = list.find((a) => a.value === value);
    expect(step?.year, `${value} in ${name}`).toBeLessThanOrEqual(d.year);
  }
}
const stopsOf = (f: Figures) => f.problems.filter((p) => p.level === 'stop').map((p) => p.title);

describe.each(YEARS)('the phones of %i', (year) => {
  it.each(klasses)('%s: can be built from parts of its year, and nobody complains', (klass) => {
    const d = template(year, klass);
    expect(d.year).toBe(year);
    expectOnSale(d, `the ${klass} phone of ${year}`);
    const serious = figures(d).problems.filter((p) => p.level !== 'tip');
    expect(serious.map((p) => `${p.title}: ${p.detail}`)).toEqual([]);
    for (const key of ['width', 'height', 'thickness', 'radius'] as const) {
      expect(d.body[key]).toBeGreaterThanOrEqual(limits[key].min);
      expect(d.body[key]).toBeLessThanOrEqual(limits[key].max);
    }
  });

  it('look different, cost more and do better from class to class', () => {
    const [entry, middle, top] = klasses.map((klass) => template(year, klass)) as [
      PhoneDesign,
      PhoneDesign,
      PhoneDesign,
    ];
    const looks = [entry, middle, top].map((d) => `${d.back.material} ${d.back.colour}`);
    expect(new Set(looks).size).toBe(3);
    expect(['plastic']).toContain(catalog.backs.find((b) => b.id === entry.back.material)!.look);
    const [low, mid, high] = [entry, middle, top].map((d) => figures(d)) as [
      Figures,
      Figures,
      Figures,
    ];
    expect(low.cost.total).toBeLessThan(mid.cost.total);
    expect(mid.cost.total).toBeLessThan(high.cost.total);
    // Sixty means that nobody complains. That is what an ordinary phone is for.
    expect(low.overall.value).toBeGreaterThanOrEqual(35);
    expect(low.overall.value).toBeLessThanOrEqual(50);
    expect(mid.overall.value).toBeGreaterThanOrEqual(54);
    expect(mid.overall.value).toBeLessThanOrEqual(67);
    expect(high.overall.value).toBeGreaterThanOrEqual(70);
    expect(high.overall.value).toBeLessThanOrEqual(88);
  });
});

describe('a face of their own', () => {
  /** Things that famous phones wore together. One of them is a coincidence, a set is a copy. */
  const traits = ({ camera, display, front, inside, brand, frame }: PhoneDesign) => ({
    corner: camera.place === 'left' && ['squircle', 'step'].includes(camera.housing),
    triangle: camera.arrangement === 'triangle',
    notch: ['notch', 'smallNotch', 'pill'].includes(display.cutout),
    face: inside.unlock.startsWith('face'),
    mirror: brand.place === 'centre' && brand.finish === 'mirror',
    round: front.button === 'round',
    metal: ['aluminium', 'steel', 'titanium', 'titaniumClad'].includes(frame.material),
  });
  it('never put on by copying: no template wears the set of a famous phone', () => {
    for (const year of YEARS)
      for (const klass of klasses) {
        const t = traits(template(year, klass));
        const where = `${klass} ${year}`;
        expect(t.triangle && t.corner, where).toBe(false);
        expect([t.corner, t.notch, t.face, t.mirror].filter(Boolean).length, where).toBeLessThan(2);
        expect(t.round && t.metal, where).toBe(false);
      }
  });
  it('changes: the top class never keeps its back for more than three years', () => {
    const backs = YEARS.filter((year) => year >= 2017).map((year) => {
      const { arrangement, housing, place } = template(year, 'top').camera;
      return `${arrangement} ${housing} ${place}`;
    });
    backs.slice(3).forEach((back, i) => expect(backs[i], back).not.toBe(back));
  });
});

describe('what the classes cost', () => {
  const costOf = (year: number, klass: (typeof klasses)[number]) =>
    figures(template(year, klass)).cost;

  it('is $120 for the middle phone of 2007, line by line', () => {
    const { total, lines } = costOf(2007, 'middle');
    const canon: [label: string, amount: number][] = [
      ['Processor', 30],
      ['Screen', 22],
      ['Memory', 8],
      ['Storage', 10],
      ['Camera', 6],
      ['Battery', 7],
      ['Body, buttons and antenna', 10],
      ['Speaker', 3],
      ['Selwick system licence', 8],
      ['Box, charger and manual', 5],
      ['Assembly and factory test', 11],
    ];
    expect(lines.map((l) => l.label)).toEqual(canon.map(([label]) => label));
    canon.forEach(([label, amount], i) =>
      expect(Math.abs(lines[i]!.amount - amount), label).toBeLessThan(0.15),
    );
    expect(Math.abs(total - 120)).toBeLessThan(0.5);
  });

  it.each([
    [2007, 'entry', 62, 78],
    [2007, 'top', 185, 235],
    [2020, 'entry', 85, 115],
    [2020, 'middle', 205, 245],
    [2020, 'top', 420, 520],
  ] as const)('in %i for the %s class lies between $%i and $%i... %i', (year, klass, low, high) => {
    const { total } = costOf(year, klass);
    expect(total).toBeGreaterThanOrEqual(low);
    expect(total).toBeLessThanOrEqual(high);
  });

  it.each(klasses)('moves smoothly from year to year: %s', (klass) => {
    YEARS.slice(1).forEach((year) => {
      const change = costOf(year, klass).total / costOf(year - 1, klass).total - 1;
      expect(change, String(year)).toBeGreaterThan(-0.08);
      // A shortage of memory makes every phone jump.
      expect(change, String(year)).toBeLessThan(shortageOf('memory', year) ? 0.18 : 0.15);
    });
  });

  it('never spends a third on one part', () => {
    for (const year of YEARS)
      for (const klass of klasses) {
        const { total, lines } = costOf(year, klass);
        for (const { label, amount } of lines)
          expect(amount / total, `${label}, ${klass} ${year}`).toBeLessThan(1 / 3);
      }
  });
});

describe('templates', () => {
  it('are worked out once, and use the nearest year outside the catalogue', () => {
    expect(template(2012, 'top')).toBe(template(2012, 'top'));
    expect(template(1990, 'entry')).toBe(template(2007, 'entry'));
    expect(template(2040, 'entry')).toBe(template(2026, 'entry'));
  });
});

describe('presets', () => {
  /** What a buyer would notice. More is better. */
  function merits(d: PhoneDesign): number[] {
    const f = figures(d);
    return [
      ...Object.values(f.scores).map((s) => s.value),
      f.battery.hours,
      f.heat.held,
      measure(d).batteryRoom,
      // What the main camera sees in the dark.
      measure(d).lenses[0]!.quality,
      d.inside.charge,
      -f.weight,
      -d.body.thickness,
      -f.cost.total,
    ];
  }

  it.each(stations.map((s) => s.id))(
    '%s: three to five, each possible on every phone of its year',
    (station) => {
      for (const year of YEARS)
        for (const klass of klasses) {
          const phone = template(year, klass);
          const copy = structuredClone(phone);
          const presets = presetsFor(station, phone);
          const where = `${klass} ${year}`;
          expect(presets.length, where).toBeGreaterThanOrEqual(3);
          expect(presets.length, where).toBeLessThanOrEqual(5);
          expect(new Set(presets.map((p) => p.id)).size).toBe(presets.length);
          for (const { id, name, blurb, apply } of presets) {
            const next = apply(phone);
            expect(stopsOf(figures(next)), `${id} on ${where}`).toEqual([]);
            expectOnSale(next, `${id} on ${where}`);
            expect(next.year).toBe(year);
            expect(next.name).toBe(phone.name);
            expect(name).toMatch(/^[A-Z]/);
            expect(blurb, id).toMatch(/^[A-Z0-9].+\.$/);
            expect(blurb, id).not.toMatch(/undefined|NaN|!| {2}/);
          }
          expect(phone, `a preset changed the ${where} phone itself`).toEqual(copy);
        }
    },
    SLOW,
  );

  it(
    'are real trade-offs: none is better at everything than another',
    () => {
      for (const { id: station } of stations.filter((s) => s.id !== 'brand'))
        for (const year of YEARS)
          for (const klass of klasses) {
            const phone = template(year, klass);
            const all = presetsFor(station, phone).map((p) => ({
              id: p.id,
              merits: merits(p.apply(phone)),
            }));
            for (const a of all)
              for (const b of all) {
                if (a === b) continue;
                const beaten =
                  a.merits.every((merit, i) => merit >= b.merits[i]!) &&
                  a.merits.some((merit, i) => merit > b.merits[i]!);
                expect(beaten, `${station}: ${a.id} beats ${b.id} on ${klass} ${year}`).toBe(false);
              }
          }
    },
    SLOW,
  );

  it('say what else they change', () => {
    const phone = template(2020, 'middle');
    const big = presetsFor('power', phone).find((p) => p.id === 'twoDays')!;
    const grown = big.apply(phone).body.thickness - phone.body.thickness;
    expect(grown).toBeGreaterThan(0.5);
    expect(big.blurb).toContain(`${Number(grown.toFixed(1))} mm thicker`);
    const cheap = presetsFor('display', phone).find((p) => p.id === 'entry')!;
    expect(cheap.apply(phone).inside.unlock).toBe('side');
    expect(cheap.blurb).toContain('fingerprint reader moves');
  });

  it('leave alone what was wrong before', () => {
    const phone = template(2020, 'middle');
    const thin = { ...phone, body: { ...phone.body, thickness: 5 } };
    const before = stopsOf(figures(thin));
    expect(before).toContain('The insides do not fit');
    for (const { apply } of presetsFor('software', thin)) {
      expect(apply(thin).body).toEqual(thin.body);
      expect(stopsOf(figures(apply(thin)))).toEqual(before);
    }
  });
});

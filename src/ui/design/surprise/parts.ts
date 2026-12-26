import { catalog, pick } from '../../../design/catalog';
import type { Amount, Lens } from '../../../design/catalog/types';
import { limits, type Typical, typical } from '../../../design/engineering';
import type { CameraArrangement, CameraHousing, PhoneDesign } from '../../../design/types';
import type { Dice } from './dice';

/** Good parts of the year: the insides, the screen and the camera. */

/** Options that are out by a year and not yet old, or the newest there is. */
export function fresh<T extends { year: number }>(list: readonly T[], year: number, age: number) {
  const out = list.filter((o) => o.year <= year);
  const recent = out.filter((o) => o.year >= year - age);
  return recent.length ? recent : [out.reduce((a, b) => (b.year > a.year ? b : a))];
}

/** The step of a ladder nearest to an amount that can be had in that year. */
const near = (list: readonly Amount[], amount: number, year: number, most = Infinity): number => {
  const steps = list.map((s) => ({ ...s, off: Math.abs(Math.log((s.value || 0.1) / amount)) }));
  const open = steps.filter((s) => s.year <= year && s.value <= most && s.value > 0);
  return open.reduce((a, b) => (b.off < a.off ? b : a), open[0]!).value;
};
const step = (n: number, by: number) => Math.round(n / by) * by;

export function freshInside(d: PhoneDesign, year: number, dice: Dice): PhoneDesign['inside'] {
  const usual = typical(year);
  const chip = dice.one(fresh(catalog.chips, year, 1));
  const modem = dice.one(fresh(catalog.modems, year, 2));
  const { min, max } = limits.battery;
  return {
    ...d.inside,
    chip: chip.id,
    ram: near(catalog.ram, usual.ram * dice.between(0.9, 1.7), year, chip.maxRam),
    storage: near(catalog.storage, usual.storage * dice.between(0.8, 2.2), year),
    battery: Math.min(max, Math.max(min, step(usual.battery * dice.between(0.92, 1.15), 50))),
    charge: near(catalog.charge, usual.charge * dice.between(0.8, 1.6), year),
    cooling: dice.one(fresh(catalog.coolings, year, 6)).id,
    modem: modem.generation >= Math.floor(usual.generation) ? modem.id : newest(year).id,
  };
}
const newest = (year: number) =>
  fresh(catalog.modems, year, 30).reduce((a, b) => (b.generation > a.generation ? b : a));

export function freshScreen(d: PhoneDesign, year: number, dice: Dice): PhoneDesign['display'] {
  const usual = typical(year);
  const inUse = pick(catalog.panels, d.display.panel);
  // A bent or see-through screen needs another that can do the same.
  const panels = fresh(catalog.panels, year, 3).filter((p) => p.flexible || !inUse.flexible);
  const panel = panels.length ? dice.one(panels) : inUse;
  const wanted = usual.ppi * (d.body.width / 25.4);
  const sharp = catalog.resolutions
    .filter((r) => r.year <= year)
    .reduce((a, b) => (Math.abs(b.across - wanted) < Math.abs(a.across - wanted) ? b : a));
  return {
    ...d.display,
    panel: panel.id,
    resolution: sharp.id,
    refresh: near(catalog.refresh, usual.refresh * dice.between(1, 1.25), year, panel.maxRefresh),
    brightness: Math.min(
      panel.maxBrightness,
      step(usual.brightness * dice.between(0.95, 1.4), limits.brightness.step),
    ),
    glass: dice.one(fresh(catalog.glasses, year, 3)).id,
  };
}

const lensesOf = (year: number, types: Lens['type'][], usual: Typical) =>
  fresh(
    catalog.lenses.filter((l) => types.includes(l.type) && l.ring <= 1.15),
    year,
    3,
  ).filter((l) => l.type !== 'wide' || l.quality >= usual.best.wide * 0.45);

/** Main lens first. More of them as the years go by. */
function chooseLenses(year: number, dice: Dice): string[] {
  const usual = typical(year);
  const mains = lensesOf(year, ['wide'], usual);
  const count =
    year < 2016
      ? 1
      : year < 2019
        ? dice.weighted([
            [1, 2],
            [2, 3],
          ])
        : dice.weighted([
            [1, 1],
            [2, 4],
            [3, 4],
          ]);
  const main = dice.one(mains.length ? mains : fresh(catalog.lenses, year, 2)).id;
  const others: Lens['type'][][] = [['ultrawide'], ['tele', 'periscope']];
  if (year < 2019 && dice.often(0.5)) others.reverse();
  const rest = others.slice(0, count - 1).map((types) => dice.one(lensesOf(year, types, usual)).id);
  return [main, ...rest];
}

type Layout = readonly [CameraArrangement, CameraHousing, PhoneDesign['camera']['place'], number];
/** Arrangements that sit well in their housing, by the number of lenses and the year they came in. */
// prettier-ignore
const LAYOUTS: Record<number, Layout[]> = {
  1: [
    ['single', 'none', 'centre', 2007], ['single', 'none', 'left', 2007], ['single', 'circle', 'centre', 2007],
    ['single', 'squircle', 'centre', 2010], ['single', 'circle', 'left', 2012], ['bar', 'bar', 'centre', 2015],
  ],
  2: [
    ['column', 'pill', 'left', 2016], ['column', 'none', 'left', 2016], ['row', 'pill', 'centre', 2016],
    ['row', 'circle', 'centre', 2016], ['column', 'islands', 'left', 2020], ['diagonal', 'squircle', 'left', 2021],
    ['bar', 'bar', 'centre', 2016], ['column', 'step', 'left', 2021],
  ],
  3: [
    ['triangle', 'squircle', 'left', 2019], ['column', 'pill', 'left', 2019], ['bar', 'bar', 'centre', 2019],
    ['ring', 'circle', 'centre', 2019], ['column', 'islands', 'left', 2020], ['triangle', 'step', 'left', 2021],
    ['row', 'pill', 'centre', 2019],
  ],
};

export function freshCamera(d: PhoneDesign, year: number, dice: Dice): PhoneDesign['camera'] {
  const lenses = chooseLenses(year, dice);
  const [arrangement, housing, place] = dice.one(
    LAYOUTS[lenses.length]!.filter(([, , , since]) => since <= year),
  );
  return {
    ...d.camera,
    lenses,
    arrangement,
    housing,
    place,
    bump: 0.6,
    scale: step(dice.between(0.85, 1.05), 0.05),
    flash:
      year < 2013 ? dice.one(['none', 'single'] as const) : dice.one(['single', 'dual'] as const),
  };
}

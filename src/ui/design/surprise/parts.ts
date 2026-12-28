import { catalog, choices, pick } from '../../../design/catalog';
import type { Amount, Lens } from '../../../design/catalog/types';
import { type Arriving, isOut, newestFirst, type Shelves } from '../../../design/days';
import { limits, type Typical, typical } from '../../../design/engineering';
import type { CameraArrangement, CameraHousing, PhoneDesign } from '../../../design/types';
import type { Dice } from './dice';
import type { Taste } from './taste';

/** Good parts of the year: the insides, the screen and the camera. */

/** Options that are out and not yet old, or the newest there is. None where nobody sells one. */
export function fresh<T extends Arriving>(list: readonly T[], shelves: Shelves, age: number): T[] {
  const out = list.filter((o) => isOut(o, shelves));
  const recent = out.filter((o) => o.year >= shelves.year - age);
  return recent.length ? recent : out.toSorted(newestFirst).slice(0, 1);
}

/** The step of a ladder nearest to an amount that can be had by then. */
const near = (
  list: readonly Amount[],
  amount: number,
  shelves: Shelves,
  most = Infinity,
): number => {
  const steps = list.map((s) => ({ ...s, off: Math.abs(Math.log((s.value || 0.1) / amount)) }));
  const open = steps.filter((s) => isOut(s, shelves) && s.value <= most && s.value > 0);
  return open.reduce((a, b) => (b.off < a.off ? b : a), open[0]!).value;
};
const step = (n: number, by: number) => Math.round(n / by) * by;

/** From plain to fine, by one figure. */
const ranked = <T>(list: readonly T[], figure: (item: T) => number) =>
  [...list].sort((a, b) => figure(a) - figure(b));

export function freshInside(
  d: PhoneDesign,
  shelves: Shelves,
  dice: Dice,
  taste: Taste,
): PhoneDesign['inside'] {
  const usual = typical(shelves.year);
  const chip = dice.leaning(
    ranked(fresh(catalog.chips, shelves, 1), (c) => c.single),
    taste.chip,
  );
  const modem = dice.one(fresh(catalog.modems, shelves, 2));
  const { min, max } = limits.battery;
  return {
    ...d.inside,
    chip: chip.id,
    ram: near(catalog.ram, usual.ram * dice.between(...taste.room), shelves, chip.maxRam),
    storage: near(catalog.storage, usual.storage * dice.between(...taste.room), shelves),
    battery: Math.min(max, Math.max(min, step(usual.battery * dice.between(...taste.battery), 50))),
    charge: near(catalog.charge, usual.charge * dice.between(...taste.charge), shelves),
    cooling: dice.one(fresh(catalog.coolings, shelves, 6)).id,
    modem: modem.generation >= Math.floor(usual.generation) ? modem.id : quickest(shelves).id,
  };
}
const quickest = (shelves: Shelves) =>
  fresh(catalog.modems, shelves, 30).reduce((a, b) => (b.generation > a.generation ? b : a));

export function freshScreen(
  d: PhoneDesign,
  shelves: Shelves,
  dice: Dice,
  taste: Taste,
): PhoneDesign['display'] {
  const usual = typical(shelves.year);
  const inUse = pick(catalog.panels, d.display.panel);
  // A bent or see-through screen needs another that can do the same.
  const panels = fresh(catalog.panels, shelves, 3).filter((p) => p.flexible || !inUse.flexible);
  const fine = ranked(panels, (p) => p.contrast + p.colour);
  const panel = panels.length ? dice.leaning(fine, taste.screen) : inUse;
  const wanted = usual.ppi * (d.body.width / 25.4);
  const sharp = catalog.resolutions
    .filter((r) => isOut(r, shelves))
    .reduce((a, b) => (Math.abs(b.across - wanted) < Math.abs(a.across - wanted) ? b : a));
  return {
    ...d.display,
    panel: panel.id,
    resolution: sharp.id,
    refresh: near(
      catalog.refresh,
      usual.refresh * dice.between(1, 1.25),
      shelves,
      panel.maxRefresh,
    ),
    brightness: Math.min(
      panel.maxBrightness,
      step(usual.brightness * dice.between(0.95, 1.4), limits.brightness.step),
    ),
    glass: dice.one(fresh(catalog.glasses, shelves, 3)).id,
  };
}

const lensesOf = (shelves: Shelves, types: Lens['type'][], usual: Typical) =>
  fresh(
    catalog.lenses.filter((l) => types.includes(l.type) && l.ring <= 1.15),
    shelves,
    3,
  ).filter((l) => l.type !== 'wide' || l.quality >= usual.best.wide * 0.45);

/** Main lens first. More of them as the years go by. */
function chooseLenses(shelves: Shelves, dice: Dice, taste: Taste): string[] {
  const { year } = shelves;
  const usual = typical(shelves.year);
  const mains = ranked(lensesOf(shelves, ['wide'], usual), (l) => l.quality);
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
  const main = dice.leaning(
    mains.length ? mains : fresh(catalog.lenses, shelves, 2),
    taste.camera,
  ).id;
  const others: Lens['type'][][] = [['ultrawide'], ['tele', 'periscope']];
  if (year < 2019 && dice.often(0.5)) others.reverse();
  const rest = others
    .slice(0, count - 1)
    .map((types) => ranked(lensesOf(shelves, types, usual), (l) => l.quality))
    .filter((list) => list.length > 0)
    .map((list) => dice.leaning(list, taste.camera).id);
  return [main, ...rest];
}

type Layout = readonly [CameraArrangement, CameraHousing, PhoneDesign['camera']['place'], number];
/** Arrangements that sit well in their housing, by the number of lenses and the year they came in. */
// prettier-ignore
const LAYOUTS: Record<number, Layout[]> = {
  1: [
    ['single', 'none', 'centre', 2007], ['single', 'none', 'left', 2007], ['single', 'circle', 'centre', 2007],
    ['single', 'slider', 'centre', 2007],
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

export function freshCamera(
  d: PhoneDesign,
  shelves: Shelves,
  dice: Dice,
  taste: Taste,
): PhoneDesign['camera'] {
  const lenses = chooseLenses(shelves, dice, taste);
  const [arrangement, housing, place] = dice.one(
    LAYOUTS[lenses.length]!.filter(
      ([arrangement, housing, , since]) =>
        since <= shelves.year &&
        isOut(pick(choices.arrangement, arrangement), shelves) &&
        isOut(pick(choices.housing, housing), shelves),
    ),
  );
  return {
    ...d.camera,
    lenses,
    arrangement,
    housing,
    place,
    bump: 0.6,
    scale: step(dice.between(0.85, 1.05), 0.05),
    flash: isOut(pick(choices.flash, 'dual'), shelves)
      ? dice.one(['single', 'dual'] as const)
      : dice.one(['none', 'single', 'xenon'] as const),
  };
}

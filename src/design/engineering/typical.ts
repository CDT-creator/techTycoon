import { catalog } from '../catalog';
import type { Chip, Lens, Panel } from '../catalog/types';
import { FIRST_YEAR, LAST_YEAR, YEARS } from '../years';
import { along, clamp, type Curve } from './maths';

/** The usual phone of each year: what buyers are used to, whatever class they buy from. */
// prettier-ignore
const usualLines = {
  /** Inches */
  diagonal: [[2007, 3.2], [2010, 3.7], [2013, 4.7], [2016, 5.3], [2019, 6.2], [2022, 6.4], [2026, 6.5]],
  thickness: [[2007, 12.5], [2010, 11], [2013, 9], [2016, 7.7], [2020, 8.2], [2026, 7.9]],
  weight: [[2007, 122], [2010, 132], [2013, 138], [2016, 152], [2019, 178], [2022, 190], [2026, 192]],
  battery: [[2007, 1150], [2010, 1450], [2013, 2300], [2016, 3000], [2019, 3900], [2022, 4600], [2026, 5200]],
  ram: [[2007, 0.125], [2009, 0.28], [2010, 0.45], [2011, 0.62], [2012, 1.05], [2013, 1.75], [2016, 3.5], [2019, 5.5], [2022, 7], [2026, 8.5]],
  storage: [[2007, 3], [2010, 12], [2013, 24], [2016, 48], [2019, 112], [2022, 176], [2026, 256]],
  ppi: [[2007, 170], [2010, 240], [2013, 340], [2016, 420], [2026, 430]],
  refresh: [[2007, 60], [2017, 60], [2020, 80], [2022, 105], [2026, 120]],
  brightness: [[2007, 300], [2012, 400], [2016, 550], [2020, 850], [2023, 1300], [2026, 1800]],
  charge: [[2007, 4], [2011, 5], [2014, 10], [2018, 20], [2021, 33], [2026, 45]],
  generation: [[2007, 2.6], [2010, 3.2], [2013, 3.8], [2016, 4.2], [2019, 4.4], [2021, 4.9], [2026, 5.2]],
  /** Share of the front that lights up. */
  front: [[2007, 0.48], [2010, 0.56], [2013, 0.66], [2016, 0.71], [2019, 0.85], [2022, 0.89], [2026, 0.92]],
  feel: [[2007, 0.34], [2012, 0.38], [2016, 0.68], [2019, 0.76], [2026, 0.8]],
  /** Years of support people are used to. */
  support: [[2007, 1], [2010, 1.4], [2011, 1.6], [2016, 2], [2019, 2.4], [2020, 2.8], [2022, 3.4], [2023, 3.8], [2025, 4.4], [2026, 4.8]],
  toughness: [[2007, 0.56], [2012, 0.52], [2018, 0.5], [2026, 0.56]],
  /** Average watts in mixed use. */
  screenDrain: [[2007, 0.2], [2013, 0.33], [2016, 0.38], [2019, 0.46], [2022, 0.55], [2026, 0.62]],
  chipDrain: [[2007, 0.4], [2013, 0.36], [2019, 0.32], [2026, 0.33]],
  /** Watts at full load of a chip that nobody calls hungry or frugal. */
  chipPower: [[2007, 0.6], [2010, 0.95], [2013, 1.7], [2016, 2.8], [2019, 3.5], [2022, 4.4], [2026, 6]],
  radioDrain: [[2007, 0.23], [2013, 0.22], [2019, 0.21], [2026, 0.21]],
} satisfies Record<string, Curve>;

/** Everything else that is always on: touch, sensors, sound. Watts. */
export const REST = 0.11;
export const VOLTS = 3.82;
/** Under this share of the usual hours of use, a phone does not last from morning to night. */
export const ENOUGH = 0.72;
/** Watt-hours a battery really gives out. */
export const energy = (mAh: number) => (mAh * VOLTS * 0.94) / 1000;

/** The best part on sale in a year, by one figure. */
function best<T extends { year: number }>(list: T[], year: number, figure: (item: T) => number) {
  return Math.max(...list.filter((item) => item.year <= year).map(figure), 0);
}
export const picture = (p: Panel) => p.contrast * 0.4 + p.colour * 0.6;
/** How quick a chip feels: mostly one core at a time. */
export const paceOf = (c: Chip) => 0.6 * c.single + 0.4 * c.multi;
/** The slowest chip that still counts as new: it came out this year or in the two before. */
const slowest = (year: number, figure: (c: Chip) => number) =>
  Math.min(...catalog.chips.filter((c) => c.year <= year && c.year > year - 3).map(figure));
/**
 * Where a chip stands in its year: 0 with the slowest new chip, 1 with the fastest there is.
 * Speeds grow by multiplying, so the way between is measured in doublings.
 */
export function standing(value: number, slow: number, fast: number): number {
  return value < slow
    ? Math.log2(value / slow) * 0.3
    : Math.min(1, Math.log(value / slow) / Math.log(fast / slow));
}
/** Giant sensors are deeper than this. They beat the best ordinary camera instead of setting it. */
const ORDINARY_DEPTH = 9;
const zooms = catalog.lenses.filter((l) => l.type === 'tele' || l.type === 'periscope');

function describeYear(year: number) {
  const line = Object.fromEntries(
    Object.entries(usualLines).map(([key, curve]) => [key, along(year, ...curve)]),
  ) as Record<keyof typeof usualLines, number>;
  const lens = (type: Lens['type']) =>
    best(
      catalog.lenses.filter((l) => l.type === type),
      year,
      (l) => l.quality,
    );
  const hours = energy(line.battery) / (line.screenDrain + line.chipDrain + line.radioDrain + REST);
  return {
    year,
    ...line,
    slow: { pace: slowest(year, paceOf), graphics: slowest(year, (c) => c.graphics) },
    hours,
    /** Hours of use people get through between two nights. Better batteries are soon used up. */
    day: hours * ENOUGH,
    best: {
      single: best(catalog.chips, year, (c) => c.single),
      multi: best(catalog.chips, year, (c) => c.multi),
      graphics: best(catalog.chips, year, (c) => c.graphics),
      pace: best(catalog.chips, year, paceOf),
      picture: best(catalog.panels, year, picture),
      wide: best(
        catalog.lenses.filter((l) => l.type === 'wide' && l.depth <= ORDINARY_DEPTH),
        year,
        (l) => l.quality,
      ),
      megapixels: best(
        catalog.lenses.filter((l) => l.type === 'wide' && l.depth <= ORDINARY_DEPTH),
        year,
        (l) => l.megapixels,
      ),
      ultrawide: lens('ultrawide'),
      zoom: best(zooms, year, (l) => l.quality),
      selfie: best(catalog.selfies, year, (s) => s.quality),
    },
  };
}
export type Typical = ReturnType<typeof describeYear>;
const years = YEARS.map(describeYear);

/** What buyers are used to in a year. Years outside the timeline use its nearest end. */
export const typical = (year: number): Typical =>
  years[clamp(Math.round(year), { min: FIRST_YEAR, max: LAST_YEAR }) - FIRST_YEAR]!;

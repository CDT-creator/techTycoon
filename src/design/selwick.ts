import { catalog } from './catalog';
import type { Chip } from './catalog/types';
import { FIRST_YEAR } from './years';

/** The system every phone runs, from a maker who sells it to everybody. One version each year. */
export const versionOf = (year: number) => Math.round(year) - FIRST_YEAR + 1;

/** The least memory and storage a version runs on at all, in gigabytes, from each year on. */
const LEAST: readonly [year: number, ram: number, storage: number][] = [
  [2007, 0.125, 0.5],
  [2010, 0.25, 2],
  [2012, 0.5, 2],
  [2014, 1, 4],
  [2018, 2, 8],
  [2020, 3, 16],
  [2023, 4, 32],
];
export function leastFor(year: number): { ram: number; storage: number } {
  const [, ram, storage] = LEAST.findLast(([from]) => from <= year) ?? LEAST[0]!;
  return { ram, storage };
}

/** The cheapest chip on sale that can use this much memory. */
export const chipFor = (ram: number, year: number): Chip =>
  catalog.chips
    .filter((c) => c.year <= year && c.maxRam >= ram)
    .reduce((low, c) => (c.cost < low.cost ? c : low));

/** How long a promise of new versions anyone would believe: longer as phones last longer. */
export const mostSupport = (year: number) => (year < 2021 ? 4 : year < 2023 ? 5 : 7);

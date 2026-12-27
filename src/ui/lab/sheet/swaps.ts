import { catalog, choices } from '../../../design/catalog';
import type { PhoneDesign } from '../../../design/types';
import { specSheet } from '../../device/spec';

export interface Swap {
  label: string;
  from: string;
  to: string;
}

/** Lines of the specification that are chosen, not worked out. */
const CHOSEN = new Set([
  'panel',
  'refresh',
  'glass',
  'cutout',
  'edges',
  'chip',
  'ram',
  'storage',
  'cooling',
  'main',
  'ultrawide',
  'zoom',
  'others',
  'selfie',
  'flash',
  'capacity',
  'charge',
  'wireless',
  'port',
  'back',
  'frame',
  'water',
  'unlock',
  'speakers',
  'haptics',
  'modem',
  'button',
  'sideKey',
]);

/** What has been swapped between two versions of a phone, in the words of its specification. */
export function swapsOf(before: PhoneDesign, after: PhoneDesign): Swap[] {
  const now = new Map(
    specSheet(after)
      .flatMap((g) => g.rows)
      .map((r) => [r.id, r.value]),
  );
  return specSheet(before)
    .flatMap((g) => g.rows)
    .filter((r) => CHOSEN.has(r.id) && now.get(r.id) !== r.value)
    .map((r) => ({ label: r.label, from: r.value, to: now.get(r.id)! }));
}

/** How many parts and options go on sale after one year and up to another. */
export function arrivedBetween(from: number, to: number): number {
  const lists = [...Object.values(catalog), ...Object.values(choices)];
  return lists.flat().filter((o) => 'year' in o && o.year > from && o.year <= to).length;
}

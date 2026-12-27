import { catalog, type ChoiceGroup, choices } from '../catalog';
import type { Amount, Option } from '../catalog/types';

/** Finds by id, or the first of the list for ids from an old save. */
function finder<T extends { id: string }>(list: T[]): (id: string) => T {
  const map = new Map(list.map((item) => [item.id, item]));
  return (id) => map.get(id) ?? list[0]!;
}
export const find = {
  chip: finder(catalog.chips),
  panel: finder(catalog.panels),
  resolution: finder(catalog.resolutions),
  glass: finder(catalog.glasses),
  lens: finder(catalog.lenses),
  selfie: finder(catalog.selfies),
  frame: finder(catalog.frames),
  back: finder(catalog.backs),
  cooling: finder(catalog.coolings),
  modem: finder(catalog.modems),
  stock: finder(catalog.stocks),
  boxItem: finder(catalog.boxItems),
};
const choiceFinders = Object.fromEntries(
  Object.entries(choices).map(([group, list]) => [group, finder(list)]),
) as Record<ChoiceGroup, (id: string) => Option>;
export const choice = (group: ChoiceGroup, id: string) => choiceFinders[group](id);

/** The step of a ladder that covers an amount. */
export const amount = (list: Amount[], value: number) =>
  list.find((a) => a.value >= value - 1e-9) ?? list[list.length - 1]!;

/** Backs that drink up water however well the phone is sealed. */
export const THIRSTY = [
  'leather',
  'suede',
  'bamboo',
  'walnut',
  'birch',
  'cork',
  'fabric',
  'denim',
  'wool',
];

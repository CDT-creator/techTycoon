import { charge, ram, refresh, storage, wireless } from './amounts';
import { backdrops } from './backdrops';
import { backs } from './backs';
import { boxItems } from './boxItems';
import { chips } from './chips';
import { colours } from './colours';
import { coolings } from './coolings';
import { frames } from './frames';
import { glasses } from './glasses';
import { lenses } from './lenses';
import { logos } from './logos';
import { modems } from './modems';
import { panels } from './panels';
import type { FallKind, Priced } from './prices';
import { resolutions } from './resolutions';
import { selfies } from './selfies';
import { stocks } from './stocks';

export { type ChoiceGroup, choices } from './choices';
export { priceIn, pricedIn, shortageOf } from './prices';

/**
 * Gives every part a name that no other has, "lenses/peri8", and notes which rule its price
 * follows over the years. A step of a ladder goes by its amount: "charge/120".
 */
const shelf = <T extends Priced & ({ id: string } | { value: number })>(
  kind: string,
  fall: FallKind,
  list: T[],
): T[] =>
  list.map((part) => ({ ...part, key: `${kind}/${'id' in part ? part.id : part.value}`, fall }));

export const catalog = {
  chips: shelf('chips', 'chip', chips),
  panels: shelf('panels', 'screen', panels),
  resolutions: shelf('resolutions', 'screen', resolutions),
  glasses: shelf('glasses', 'screen', glasses),
  lenses: shelf('lenses', 'camera', lenses),
  selfies: shelf('selfies', 'camera', selfies),
  frames: shelf('frames', 'body', frames),
  backs: shelf('backs', 'body', backs),
  coolings: shelf('coolings', 'small', coolings),
  modems: shelf('modems', 'radio', modems),
  ram: shelf('ram', 'memory', ram),
  storage: shelf('storage', 'storage', storage),
  refresh: shelf('refresh', 'screen', refresh),
  charge: shelf('charge', 'small', charge),
  wireless: shelf('wireless', 'small', wireless),
  stocks: shelf('stocks', 'box', stocks),
  boxItems: shelf('boxItems', 'box', boxItems),
  colours,
  backdrops,
  logos,
};

/** Find an option by id. Falls back to the first, so an old or damaged save still opens. */
export function pick<T extends { id: string }>(list: T[], id: string): T {
  return list.find((item) => item.id === id) ?? list[0]!;
}

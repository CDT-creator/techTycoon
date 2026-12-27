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

/** Notes on every part which rule its price follows over the years. */
const falling = <T extends Priced>(fall: FallKind, list: T[]): T[] =>
  list.map((part) => ({ ...part, fall }));

export const catalog = {
  chips: falling('chip', chips),
  panels: falling('screen', panels),
  resolutions: falling('screen', resolutions),
  glasses: falling('screen', glasses),
  lenses: falling('camera', lenses),
  selfies: falling('camera', selfies),
  frames: falling('body', frames),
  backs: falling('body', backs),
  coolings: falling('small', coolings),
  modems: falling('radio', modems),
  ram: falling('memory', ram),
  storage: falling('storage', storage),
  refresh: falling('screen', refresh),
  charge: falling('small', charge),
  wireless: falling('small', wireless),
  stocks: falling('box', stocks),
  boxItems: falling('box', boxItems),
  colours,
  backdrops,
  logos,
};

/** Find an option by id. Falls back to the first, so an old or damaged save still opens. */
export function pick<T extends { id: string }>(list: T[], id: string): T {
  return list.find((item) => item.id === id) ?? list[0]!;
}

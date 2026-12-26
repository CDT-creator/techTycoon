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
import { resolutions } from './resolutions';
import { selfies } from './selfies';
import { stocks } from './stocks';

export { type ChoiceGroup, choices } from './choices';

export const catalog = {
  chips,
  panels,
  resolutions,
  glasses,
  lenses,
  selfies,
  frames,
  backs,
  coolings,
  modems,
  ram,
  storage,
  refresh,
  charge,
  wireless,
  stocks,
  boxItems,
  colours,
  backdrops,
  logos,
};

/** Find an option by id. Falls back to the first, so an old or damaged save still opens. */
export function pick<T extends { id: string }>(list: T[], id: string): T {
  return list.find((item) => item.id === id) ?? list[0]!;
}

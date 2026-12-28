import { catalog, choices } from '../../design/catalog';
import type { Amount, Option } from '../../design/catalog/types';
import { gigabytes } from '../../design/engineering';
import { watts } from '../../design/engineering/words';
import type { StationId } from '../../design/stations';
import type { Place } from '../types';

interface Kind {
  /** What stands over a picture of it. */
  name: string;
  /** How much of a stir a thing of this kind makes. The greatest is told first. */
  stir: number;
  /** Where it can be tried: a bench and a page of the lab, or the box. */
  at: `${StationId}/${string}` | 'box' | null;
}
/** Everything that can come into the shops, by the shelf it lies on in the catalogue. */
const kinds = {
  unlock: { name: 'Unlocking', stir: 10, at: 'features/unlock' },
  panels: { name: 'Screen', stir: 9, at: 'display/panel' },
  water: { name: 'Water', stir: 9, at: 'features/water' },
  lenses: { name: 'Camera', stir: 8, at: 'optics/lenses' },
  modems: { name: 'Radio', stir: 8, at: 'core/radio' },
  port: { name: 'Plug', stir: 8, at: 'power/port' },
  selwick: { name: 'System', stir: 8, at: 'software/promise' },
  rivals: { name: 'New in the shops', stir: 8, at: null },
  backs: { name: 'Back', stir: 7, at: 'materials/back' },
  cutout: { name: 'Front', stir: 7, at: 'display/shape' },
  refresh: { name: 'Movement', stir: 7, at: 'display/sharpness' },
  chips: { name: 'Chip', stir: 6, at: 'core/chip' },
  frontButton: { name: 'Button', stir: 6, at: 'features/keys' },
  frames: { name: 'Frame', stir: 5, at: 'materials/frame' },
  coolings: { name: 'Cooling', stir: 5, at: 'core/cooling' },
  selfies: { name: 'Front camera', stir: 5, at: 'optics/front' },
  speakers: { name: 'Sound', stir: 5, at: 'features/sound' },
  charge: { name: 'Charging', stir: 5, at: 'power/charging' },
  wireless: { name: 'Charging without a cable', stir: 5, at: 'power/charging' },
  profile: { name: 'Edge', stir: 5, at: 'drawing/edges' },
  glasses: { name: 'Glass', stir: 4, at: 'display/glass' },
  resolutions: { name: 'Sharpness', stir: 4, at: 'display/sharpness' },
  haptics: { name: 'Buzz', stir: 4, at: 'features/sound' },
  sideKey: { name: 'Side keys', stir: 4, at: 'features/keys' },
  arrangement: { name: 'Camera layout', stir: 4, at: 'optics/layout' },
  housing: { name: 'Camera housing', stir: 3, at: 'optics/housing' },
  flash: { name: 'Flash', stir: 3, at: 'optics/front' },
  ram: { name: 'Memory', stir: 3, at: 'core/memory' },
  storage: { name: 'Storage', stir: 3, at: 'core/memory' },
  pattern: { name: 'Pattern', stir: 2, at: 'brand/pattern' },
  logoFinish: { name: 'Logo', stir: 2, at: 'brand/logo' },
  wallpaper: { name: 'Wallpaper', stir: 1, at: 'brand/screen' },
  grille: { name: 'Grille', stir: 1, at: 'features/sound' },
  boxStyle: { name: 'Box', stir: 3, at: 'box' },
  boxItems: { name: 'In the box', stir: 2, at: 'box' },
  stocks: { name: 'Paper', stir: 1, at: 'box' },
  boxPattern: { name: 'Print', stir: 1, at: 'box' },
  boxPrint: { name: 'Print', stir: 1, at: 'box' },
  tray: { name: 'Tray', stir: 1, at: 'box' },
  seal: { name: 'Seal', stir: 1, at: 'box' },
} satisfies Record<string, Kind>;
export type ArrivalKind = keyof typeof kinds;
export const kindBy = (id: ArrivalKind): Kind => kinds[id];

/** Where something of a kind can be tried, as a link in the news. */
export function placeOf(id: ArrivalKind): Place | null {
  const { at } = kindBy(id);
  if (!at || at === 'box') return at && { at };
  const [bench, page] = at.split('/') as [StationId, string];
  return { at: 'lab', bench, page };
}

const steps = (list: Amount[], name: (value: number) => string): Option[] =>
  list.map((a) => ({ ...a, id: `${a.value}`, name: name(a.value), blurb: a.blurb ?? '' }));
/** The steps of a ladder have no names of their own. */
const LADDERS = {
  ram: steps(catalog.ram, (n) => `${gigabytes(n)} of memory`),
  storage: steps(catalog.storage, (n) => `${gigabytes(n)} of storage`),
  refresh: steps(catalog.refresh, (n) => `${n}\u00a0Hz`),
  charge: steps(catalog.charge, (n) => (n ? `${watts(n)} charging` : 'No charging by cable')),
  wireless: steps(catalog.wireless, (n) => `${watts(n)} without a cable`),
};

/** Everything of a kind that a phone or its box can have. Neither rivals nor the system are parts. */
export function optionsOf(id: ArrivalKind): readonly Option[] {
  if (id === 'rivals' || id === 'selwick') return [];
  if (id in LADDERS) return LADDERS[id as keyof typeof LADDERS];
  return id in choices
    ? choices[id as keyof typeof choices]
    : (catalog[id as keyof typeof catalog] as Option[]);
}
export const arrivalKinds = Object.keys(kinds) as ArrivalKind[];

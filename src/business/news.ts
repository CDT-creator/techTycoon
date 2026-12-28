import { buyers, marketOf, peopleIn, wishesOf } from '../design/buyers';
import { catalog, choices, priceIn } from '../design/catalog';
import type { Amount, Option } from '../design/catalog/types';
import { gigabytes, type ScoreId, typical } from '../design/engineering';
import { mAh, mm, watts } from '../design/engineering/words';
import type { StationId } from '../design/stations';
import type { BuyerId } from '../design/types';
import { FIRST_YEAR, LAST_YEAR } from '../design/years';

/** Something that can be put into a phone from this year on. */
export interface Arrival {
  /** Its id in the catalogue, and the shelf it stands on there. */
  id: string;
  kind: ArrivalKind;
  name: string;
  /** One sentence with a plus and a minus, as in the lab. */
  blurb: string;
  /** Dollars a phone, this year. */
  price: number;
  bench: StationId;
  page: string;
}
export type ArrivalKind =
  | 'chip'
  | 'panel'
  | 'lens'
  | 'selfie'
  | 'unlock'
  | 'cutout'
  | 'back'
  | 'frame'
  | 'modem'
  | 'water'
  | 'cooling'
  | 'charge'
  | 'wireless'
  | 'speakers'
  | 'port'
  | 'glass'
  | 'resolution'
  | 'refresh';

/** What each kind is called over a picture. */
export const KIND_NAME: Record<ArrivalKind, string> = {
  chip: 'Chip',
  panel: 'Screen',
  lens: 'Camera',
  selfie: 'Front camera',
  unlock: 'Unlocking',
  cutout: 'Front',
  back: 'Back',
  frame: 'Frame',
  modem: 'Radio',
  water: 'Water',
  cooling: 'Cooling',
  charge: 'Charging',
  wireless: 'Charging without a cable',
  speakers: 'Sound',
  port: 'Plug',
  glass: 'Glass',
  resolution: 'Sharpness',
  refresh: 'Movement',
};

interface Shelf {
  kind: ArrivalKind;
  bench: StationId;
  page: string;
  /** How much of a stir a thing of this kind makes. */
  stir: number;
  options: Option[];
}
const steps = (list: Amount[], id: string, name: (value: number) => string): Option[] =>
  list.map((a) => ({ ...a, id: `${id}${a.value}`, name: name(a.value), blurb: a.blurb ?? '' }));

/** The shelves that make news. Memory, paper and paint arrive without anybody writing about it. */
const shelves: Shelf[] = [
  { kind: 'panel', bench: 'display', page: 'panel', stir: 9, options: catalog.panels },
  { kind: 'lens', bench: 'optics', page: 'lenses', stir: 8, options: catalog.lenses },
  { kind: 'unlock', bench: 'features', page: 'unlock', stir: 10, options: choices.unlock },
  { kind: 'modem', bench: 'core', page: 'radio', stir: 8, options: catalog.modems },
  { kind: 'chip', bench: 'core', page: 'chip', stir: 6, options: catalog.chips },
  { kind: 'cutout', bench: 'display', page: 'shape', stir: 7, options: choices.cutout },
  { kind: 'back', bench: 'materials', page: 'back', stir: 7, options: catalog.backs },
  { kind: 'water', bench: 'features', page: 'water', stir: 9, options: choices.water },
  { kind: 'frame', bench: 'materials', page: 'frame', stir: 5, options: catalog.frames },
  { kind: 'cooling', bench: 'core', page: 'cooling', stir: 5, options: catalog.coolings },
  { kind: 'selfie', bench: 'optics', page: 'front', stir: 5, options: catalog.selfies },
  { kind: 'port', bench: 'power', page: 'port', stir: 8, options: choices.port },
  { kind: 'speakers', bench: 'features', page: 'sound', stir: 5, options: choices.speakers },
  { kind: 'glass', bench: 'display', page: 'glass', stir: 4, options: catalog.glasses },
  {
    kind: 'resolution',
    bench: 'display',
    page: 'sharpness',
    stir: 4,
    options: catalog.resolutions,
  },
  {
    kind: 'charge',
    bench: 'power',
    page: 'charging',
    stir: 5,
    options: steps(catalog.charge, 'charge', (n) => `${watts(n)} charging`),
  },
  {
    kind: 'wireless',
    bench: 'power',
    page: 'charging',
    stir: 5,
    options: steps(catalog.wireless, 'wireless', (n) => `${watts(n)} without a cable`),
  },
  {
    kind: 'refresh',
    bench: 'display',
    page: 'sharpness',
    stir: 7,
    options: steps(catalog.refresh, 'refresh', (n) => `${n}\u00a0Hz`),
  },
];
/** Of one kind, this many are news. The rest are only more of the same. */
const OF_A_KIND = 2;
const MOST = 9;

/** What arrived in a year, the greatest news first. Not everything, only what is worth a look. */
export function arrivalsOf(year: number, most = MOST): Arrival[] {
  const found = shelves.flatMap(({ kind, bench, page, stir, options }) =>
    options
      .filter((o) => o.year === year)
      .sort((a, b) => priceIn(b, year) - priceIn(a, year))
      .slice(0, OF_A_KIND)
      .map((o, i) => ({
        // The second of a kind stands behind the first of any other.
        rank: stir - i * 4,
        item: {
          id: o.id,
          kind,
          name: o.name,
          blurb: o.blurb,
          price: priceIn(o, year),
          bench,
          page,
        } satisfies Arrival,
      })),
  );
  return found
    .sort((a, b) => b.rank - a.rank)
    .slice(0, most)
    .map(({ item }) => item);
}

/** One thing in which the phone that everybody has moved on. */
export interface Shift {
  id: 'screen' | 'thickness' | 'battery' | 'memory' | 'storage' | 'hours' | 'charging';
  name: string;
  was: string;
  now: string;
}
const one = (n: number) => n.toFixed(1).replace('.0', '');
const things: [Shift['id'], string, (y: ReturnType<typeof typical>) => [number, string]][] = [
  ['screen', 'Screen', (y) => [y.diagonal, `${one(y.diagonal)} inches`]],
  ['battery', 'Battery', (y) => [y.battery, mAh(Math.round(y.battery / 50) * 50)]],
  ['thickness', 'Thickness', (y) => [y.thickness, mm(y.thickness)]],
  ['memory', 'Memory', (y) => [y.ram, gigabytes(Number(y.ram.toFixed(y.ram < 1 ? 2 : 0)))]],
  ['storage', 'Storage', (y) => [y.storage, gigabytes(Math.round(y.storage))]],
  ['charging', 'Charging', (y) => [y.charge, watts(Math.round(y.charge))]],
];

/** How the ordinary phone changed in a year, the greatest change first. */
export function shiftsOf(year: number, since = year - 1): Shift[] {
  if (year <= FIRST_YEAR) return [];
  const [before, after] = [typical(since), typical(year)];
  return things
    .map(([id, name, of]) => {
      const [[a, was], [b, now]] = [of(before), of(after)];
      return { by: Math.abs(b / a - 1), shift: { id, name, was, now } };
    })
    .filter(({ by, shift }) => by > 0.005 && shift.was !== shift.now)
    .sort((a, b) => b.by - a.by)
    .map(({ shift }) => shift);
}

/** What one group of buyers wants now, and what has changed. */
export interface Mood {
  id: BuyerId;
  people: number;
  /** Share by which the group grew. */
  growth: number;
  price: [low: number, high: number];
  /** Scores they ask more of than last year, with the wish as it is now. */
  asksMore: { score: ScoreId; from: number; to: number }[];
}
export function moodsOf(year: number, since = Math.max(FIRST_YEAR, year - 1)): Mood[] {
  return buyers.map(({ id, weights }) => {
    const [now, before] = [marketOf(id, year), marketOf(id, since)];
    const [wants, wanted] = [wishesOf(id, year), wishesOf(id, since)];
    return {
      id,
      people: now.people,
      growth: now.people / before.people - 1,
      price: now.price,
      asksMore: (Object.keys(wants) as ScoreId[])
        .filter((score) => wants[score] > wanted[score])
        .sort((a, b) => weights[b] - weights[a])
        .map((score) => ({ score, from: wanted[score], to: wants[score] })),
    };
  });
}

/** Everything the page of 1 January has to say. */
export interface YearNews {
  year: number;
  arrivals: Arrival[];
  shifts: Shift[];
  moods: Mood[];
  /** Everybody who buys a phone in sixteen weeks. */
  people: number;
}
export const newsOf = (when: number): YearNews => {
  // After the last year of the catalogue nothing moves any more, buyers included.
  const year = Math.min(when, LAST_YEAR);
  return {
    year,
    arrivals: arrivalsOf(year),
    shifts: shiftsOf(year),
    moods: moodsOf(year),
    people: peopleIn(year),
  };
};

/** How the price of one kind of part moves after it arrives. */
interface Fall {
  /** What a part costs extra in its first year, while only one factory can make it. */
  first: number;
  /** Share of the price that is left after each further year. */
  keep: number;
  /** It never falls below this share of its price. */
  floor: number;
}

/** One simple rule for each kind of part. Anything with silicon in it falls fastest. */
export const falls = {
  chip: { first: 0.12, keep: 0.93, floor: 0.5 },
  memory: { first: 0.2, keep: 0.88, floor: 0.35 },
  screen: { first: 0.15, keep: 0.93, floor: 0.5 },
  camera: { first: 0.15, keep: 0.92, floor: 0.45 },
  radio: { first: 0.3, keep: 0.88, floor: 0.35 },
  /** Charging, sensors, speakers, cooling and other small parts. */
  small: { first: 0.15, keep: 0.92, floor: 0.5 },
  /** Frames, backs and finishes: the metal costs what it costs, only the work gets quicker. */
  body: { first: 0.1, keep: 0.97, floor: 0.75 },
  /** Card and paper do not get cheaper. */
  box: { first: 0, keep: 1, floor: 1 },
} satisfies Record<string, Fall>;
export type FallKind = keyof typeof falls;

/** A part that has not arrived yet can only be had as a hand-made sample. */
const SAMPLE = 0.3;
/** The game begins here, with parts that were already a year old. */
const START = 2007;

export interface Priced {
  year: number;
  /** Dollars once it has been on sale for a year. */
  cost: number;
  /** Which rule its price follows. Without one it stays as it is. */
  fall?: FallKind;
}

/** What a part costs in a year: dear when it is new, then cheaper every year. */
export function priceIn({ year: arrived, cost, fall }: Priced, year: number): number {
  if (!fall) return cost;
  const { first, keep, floor } = falls[fall];
  const age = year - (arrived <= START ? START - 1 : arrived);
  const share =
    age < 0
      ? (1 + first) * (1 + SAMPLE)
      : age === 0
        ? 1 + first
        : Math.max(floor, keep ** (age - 1));
  return Math.round(cost * share * 100) / 100;
}

const shelves = new WeakMap<readonly Priced[], Map<number, readonly Priced[]>>();

/**
 * The same options with `cost` as it is in a year, for menus that show prices.
 * Worked out once, so the list and its options stay the same objects between visits.
 */
export function pricedIn<T extends Priced>(list: T[], year: number): T[] {
  const years = shelves.get(list) ?? new Map<number, readonly Priced[]>();
  shelves.set(list, years);
  // Without `fall`, because these prices are worked out and must not fall a second time.
  const shelf =
    years.get(year) ??
    list.map((option) => ({ ...option, cost: priceIn(option, year), fall: undefined }));
  years.set(year, shelf);
  return shelf as T[];
}

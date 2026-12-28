import { type Arriving, dayNumber, isOut, type Shelves } from '../../design/days';

/** Anything that can be shown as an option card. Catalogue entries fit as they are. */
export interface Choice extends Partial<Arriving> {
  id: string;
  name: string;
  blurb?: string;
  cost?: number;
}
export interface Sort<T> {
  id: string;
  label: string;
  by(option: T): number;
  /** Largest first. */
  descending?: boolean;
}
export interface Section<T> {
  title: string;
  options: T[];
}

/**
 * Cheapest and newest are offered whenever the options differ in them. `price` is what the
 * cards show, where that is not the price in the catalogue.
 */
export function sortsFor<T extends Choice>(
  options: readonly T[],
  extra: Sort<T>[] = [],
  price: (o: T) => number | undefined = (o) => o.cost,
): Sort<T>[] {
  const differ = (get: (o: T) => number | undefined) =>
    options.some((o) => get(o) !== get(options[0]!));
  const sorts: Sort<T>[] = [];
  if (differ((o) => o.cost))
    sorts.push({ id: 'cost', label: 'Lowest cost', by: (o) => price(o) ?? 0 });
  if (differ(cameOn)) sorts.push({ id: 'year', label: 'Newest', by: cameOn, descending: true });
  return [...sorts, ...extra];
}

interface Arrangement<T> {
  /** What the choice is made from. Without shelves everything is there. */
  shelves?: Shelves;
  sort?: Sort<T>;
  section?(option: T): string;
  chosen: ReadonlySet<string>;
}

const dated = (o: Choice): o is Choice & Arriving => o.year !== undefined;
const cameOn = (o: Choice) => (dated(o) ? dayNumber(o) : 0);
/** Whether something can be chosen. What is in use always counts, or it could not be put back. */
export const onSale = (o: Choice, shelves: Shelves, chosen: ReadonlySet<string>) =>
  !dated(o) || isOut(o, shelves) || chosen.has(o.id);

/**
 * Splits what is on sale into sections. Nothing speaks of what is still to come: new things come as
 * news, on their own day. Sorting puts everything in a single list.
 */
export function arrange<T extends Choice>(options: readonly T[], a: Arrangement<T>): Section<T>[] {
  const { sort, shelves, chosen } = a;
  const open = options.filter((o) => !shelves || onSale(o, shelves, chosen));
  if (sort) {
    const way = sort.descending ? -1 : 1;
    open.sort((x, y) => (sort.by(x) - sort.by(y)) * way);
  }
  const groups = new Map<string, T[]>();
  for (const o of open) {
    const title = (!sort && a.section?.(o)) || '';
    groups.set(title, [...(groups.get(title) ?? []), o]);
  }
  return [...groups].map(([title, list]) => ({ title, options: list }));
}

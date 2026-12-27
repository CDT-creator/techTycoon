/** Anything that can be shown as an option card. Catalogue entries fit as they are. */
export interface Choice {
  id: string;
  name: string;
  blurb?: string;
  year?: number;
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
  if (differ((o) => o.year))
    sorts.push({ id: 'year', label: 'Newest', by: (o) => o.year ?? 0, descending: true });
  return [...sorts, ...extra];
}

interface Arrangement<T> {
  year: number;
  sort?: Sort<T>;
  section?(option: T): string;
  chosen: ReadonlySet<string>;
  showLocked: boolean;
}

/**
 * Splits options into sections. Locked ones come last, soonest first, and one
 * that is in use always shows. Sorting puts everything in a single list.
 */
export function arrange<T extends Choice>(options: readonly T[], a: Arrangement<T>): Section<T>[] {
  const isLater = (o: T) => (o.year ?? 0) > a.year && !a.chosen.has(o.id);
  const open = options.filter((o) => !isLater(o));
  const later = a.showLocked
    ? options.filter(isLater).sort((x, y) => (x.year ?? 0) - (y.year ?? 0))
    : [];
  const { sort } = a;
  if (sort) {
    const way = sort.descending ? -1 : 1;
    open.sort((x, y) => (sort.by(x) - sort.by(y)) * way);
  }
  const groups = new Map<string, T[]>();
  for (const o of [...open, ...later]) {
    const title = (!sort && a.section?.(o)) || '';
    groups.set(title, [...(groups.get(title) ?? []), o]);
  }
  return [...groups].map(([title, list]) => ({ title, options: list }));
}

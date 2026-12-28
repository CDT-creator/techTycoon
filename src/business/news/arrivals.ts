import { priceIn } from '../../design/catalog';
import { type Day, dayNumber, FIRST_DAY, isOut, type Shelves } from '../../design/days';
import { rivals } from '../../design/presets';
import { versionDay } from '../../design/selwick';
import { versionIn } from '../../design/versions';
import { FIRST_YEAR, LAST_YEAR } from '../../design/years';
import type { Place } from '../types';
import { headlineOf } from './headlines';
import { type ArrivalKind, arrivalKinds, kindBy, optionsOf, placeOf } from './kinds';

/** Something that comes into the shops on its day: a part, a version of the system, a rival's phone. */
export interface Arrival {
  /** Its name among all of them: "lenses/peri8", "selwick/4", "rivals/rival-keep". */
  key: string;
  kind: ArrivalKind;
  /** What to write over it: "Camera". */
  label: string;
  name: string;
  /** One or two sentences, as in the lab. */
  blurb: string;
  year: number;
  on: Day;
  /** Dollars a phone in its first year. A rival and a system have none. */
  price?: number;
  /** Where it can be tried. */
  place: Place | null;
  /** The phone, for a rival. */
  rival?: string;
  /** A real first, which stopped the clock. */
  headline: boolean;
}

/** Everything that came on one day stands together, the greatest news first. */
const inOrder = (a: Arrival, b: Arrival) =>
  dayNumber(a) - dayNumber(b) ||
  Number(b.headline) - Number(a.headline) ||
  kindBy(b.kind).stir - kindBy(a.kind).stir;

const told = (kind: ArrivalKind) => ({ kind, label: kindBy(kind).name, place: placeOf(kind) });

function partsOfYear(year: number): Arrival[] {
  return arrivalKinds.flatMap((kind) =>
    optionsOf(kind)
      .filter((o) => o.year === year && o.key)
      .map((o) => ({
        ...told(kind),
        key: o.key!,
        name: o.name,
        blurb: o.blurb,
        year,
        on: o.on ?? FIRST_DAY,
        price: priceIn(o, year),
        headline: !!headlineOf(o.key!),
      })),
  );
}
const rivalsOfYear = (year: number): Arrival[] =>
  rivals
    .filter(({ design }) => design.year === year)
    .map(({ company, design, about }) => ({
      ...told('rivals'),
      key: `rivals/${design.id}`,
      name: `${company.name} ${design.name}`,
      blurb: about,
      year,
      on: design.day!,
      rival: design.id,
      headline: false,
    }));
function systemOfYear(year: number): Arrival[] {
  // The first version was there when the game began.
  if (year === FIRST_YEAR) return [];
  const { number, title, about } = versionIn({ year });
  return [
    {
      ...told('selwick'),
      key: `selwick/${number}`,
      name: `Selwick ${number}`,
      blurb: `${title}. ${about}`,
      year,
      on: versionDay(year),
      headline: false,
    },
  ];
}

const years = new Map<number, Arrival[]>();
/**
 * Everything that comes in a year, in the order of its days. What was there when the game began did
 * not come, so 2007 has only what came later in it.
 */
export function arrivalsIn(year: number): Arrival[] {
  if (year < FIRST_YEAR || year > LAST_YEAR) return [];
  const known = years.get(year);
  if (known) return known;
  const all = [...partsOfYear(year), ...rivalsOfYear(year), ...systemOfYear(year)]
    .filter(({ on }) => year > FIRST_YEAR || on > FIRST_DAY)
    .toSorted(inOrder);
  years.set(year, all);
  return all;
}

/** One arrival by its key, for a card or a page that only holds the key. */
export function arrivalOf(key: string, year: number): Arrival | undefined {
  return arrivalsIn(year).find((a) => a.key === key);
}

/** What has come this year up to today, the latest first. Nothing in it speaks of the rest. */
export const newSoFar = (shelves: Shelves): Arrival[] =>
  arrivalsIn(shelves.year)
    .filter((a) => isOut(a, shelves))
    .toReversed();

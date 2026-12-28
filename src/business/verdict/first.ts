import { isNew, type Shelves } from '../../design/days';
import { listed, mm } from '../../design/engineering/words';
import { rivalsOn } from '../../design/shops';
import { template } from '../../design/templates';
import type { StationId } from '../../design/stations';
import type { PhoneDesign } from '../../design/types';
import { factsOf, figuresOf } from '../../design/worked';
import { rivalsOnSale } from '../price/rivals';
import type { Line, Topic } from '../types';
import { noveltiesIn } from './novel';

export const MOST_FIRST = 0.3;
const STEP = 0.1;

/** Everything that can be had in the phone of a rival, by id. */
const soldByOthers = (shop: Shelves) =>
  new Set(rivalsOn(shop).flatMap(({ design }) => noveltiesIn(factsOf(design)).map((n) => n.id)));

/** What is new in a phone and in no other on sale that day. */
export function freshIn(design: PhoneDesign, shop: Shelves) {
  const known = soldByOthers(shop);
  return noveltiesIn(factsOf(design)).filter(({ id, part }) => isNew(part, shop) && !known.has(id));
}

/** Something a phone can be best at, in words that give the number. */
interface Race {
  about: Topic;
  bench: StationId;
  page: string;
  of(d: PhoneDesign): number;
  /** Whether it is ahead by enough for a reviewer to write it down. */
  wins(ours: number, best: number): boolean;
  says(ours: number, best: number): string;
}
const points = (id: 'camera' | 'screen' | 'speed') => (d: PhoneDesign) =>
  figuresOf(d).scores[id].value;
const least = (best: number, n: number) => Math.min(best, n);
const CLEAR = 6;

const races: (Race & { less?: true })[] = [
  {
    bench: 'power',
    page: 'battery',
    about: 'hours',
    of: (d) => figuresOf(d).battery.hours,
    wins: (ours, best) => ours >= best * 1.12,
    says: (ours, best) => `It runs for ${ours} hours. The next best on sale manages ${best}.`,
  },
  {
    bench: 'drawing',
    page: 'thickness',
    about: 'thinnest',
    less: true,
    of: (d) => d.body.thickness,
    wins: (ours, best) => ours <= best * 0.94,
    says: (ours, best) =>
      `At ${mm(ours)} it is the thinnest in the shop. The next one is ${mm(best)}.`,
  },
  {
    bench: 'optics',
    page: 'lenses',
    about: 'pictures',
    of: points('camera'),
    wins: (ours, best) => ours >= best + CLEAR,
    says: () => 'No phone in the shop takes better pictures.',
  },
  {
    bench: 'display',
    page: 'panel',
    about: 'screen',
    of: points('screen'),
    wins: (ours, best) => ours >= best + CLEAR,
    says: () => 'No screen in the shop looks better.',
  },
  {
    bench: 'core',
    page: 'chip',
    about: 'quick',
    of: points('speed'),
    wins: (ours, best) => ours >= best + CLEAR,
    says: () => 'Nothing in the shop is quicker.',
  },
];

/** What is in the shops to be compared with: the rivals, and the best of the ordinary phones. */
const others = (shop: Shelves) => [
  ...rivalsOnSale(shop).map(({ now }) => now),
  template(shop.year, 'top', shop.day),
];

/**
 * Up to 0.3 for being first: with a new part that no rival sells on the day the phone comes into
 * the shops, or ahead of everything that stands there.
 */
export function firstLines(design: PhoneDesign, shop: Shelves): Line[] {
  const lines: Line[] = [];
  const fresh = freshIn(design, shop);
  const [one] = fresh;
  if (one)
    lines.push({
      text: `Nobody else sells ${listed(
        fresh.slice(0, 3).map(({ what }) => what),
        'or',
      )} yet.`,
      effect: fresh.length > 2 ? STEP * 2 : STEP,
      place: { at: 'lab', bench: one.bench },
      about: 'new',
    });
  const beside = others(shop);
  for (const { of, wins, says, less, bench, page, about } of races) {
    const ours = of(design);
    const best = beside.map(of).reduce(less ? least : (a, b) => Math.max(a, b));
    if (wins(ours, best))
      lines.push({
        text: says(ours, best),
        effect: STEP,
        place: { at: 'lab', bench, page },
        about,
      });
  }
  if (!lines.length) return [{ text: 'It is first with nothing.', effect: 0 }];
  const sum = Math.round(lines.reduce((total, { effect }) => total + effect, 0) * 10) / 10;
  if (sum > MOST_FIRST)
    lines.push({
      text: 'Being first earns no more than that.',
      effect: Math.round((MOST_FIRST - sum) * 10) / 10,
    });
  return lines;
}

import { buyers, marketOf, peopleIn, wishesOf } from '../../design/buyers';
import { shortageOf } from '../../design/catalog';
import { gigabytes, type ScoreId, typical } from '../../design/engineering';
import { mAh, mm, watts } from '../../design/engineering/words';
import { template } from '../../design/templates';
import type { BuyerId } from '../../design/types';
import { figuresOf } from '../../design/worked';
import { FIRST_YEAR, LAST_YEAR } from '../../design/years';

/** One thing in which the phone that everybody has moved on. */
export interface Shift {
  id: 'screen' | 'thickness' | 'battery' | 'memory' | 'storage' | 'charging';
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

/** What the same phone costs to make this year and what it cost last year, in dollars. */
export interface Bill {
  /** The whole phone: the middle class of last December, part for part. */
  was: number;
  now: number;
  /** The lines of its bill that moved most, the greatest move first. */
  lines: { label: string; was: number; now: number }[];
  /** Why some parts are dearer than they would be, in a sentence each. */
  notes: string[];
}
const TOLD = 4;
/** Null in the first year, when there is no bill to compare with. */
export function billOf(year: number): Bill | null {
  if (year <= FIRST_YEAR) return null;
  const phone = template(year - 1, 'middle', '12-31');
  const [before, after] = [phone, { ...phone, year }].map((d) => figuresOf(d).cost) as [
    ReturnType<typeof figuresOf>['cost'],
    ReturnType<typeof figuresOf>['cost'],
  ];
  const lines = before.lines
    // Whoever has little memory for the year pays half of it, which is no news about its price.
    .filter(({ label }) => !label.includes('licence'))
    .map(({ label, amount }) => ({
      label,
      was: amount,
      now: after.lines.find((l) => l.label === label)?.amount ?? 0,
    }))
    .filter(({ was, now }) => Math.abs(now - was) >= 0.05)
    .sort((a, b) => Math.abs(b.now - b.was) - Math.abs(a.now - a.was))
    .slice(0, TOLD);
  const notes = [shortageOf('memory', year), shortageOf('storage', year)].flatMap(
    (shortage) => shortage?.why ?? [],
  );
  return { was: before.total, now: after.total, lines, notes };
}

/** Everything the page of 1 January has to say: what buyers now expect, and what parts now cost. */
export interface YearNews {
  year: number;
  shifts: Shift[];
  moods: Mood[];
  /** Everybody who buys a phone in sixteen weeks. */
  people: number;
  bill: Bill | null;
}
export const newsOf = (when: number): YearNews => {
  // After the last year of the catalogue nothing moves any more, buyers included.
  const year = Math.min(when, LAST_YEAR);
  return {
    year,
    shifts: shiftsOf(year),
    moods: moodsOf(year),
    people: peopleIn(year),
    bill: billOf(year),
  };
};

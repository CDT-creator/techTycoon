import type { ScoreId } from './engineering';
import type { BuyerId } from './types';
import { FIRST_YEAR } from './years';

/** A group of people who buy phones: a face, a wish and what they care about. */
export interface Buyer {
  id: BuyerId;
  name: string;
  /** Somebody from the group, "Tom, 41". */
  face: string;
  wish: string;
  /** How much each score counts. They add up to 1. */
  weights: Record<ScoreId, number>;
}
export interface Market {
  /** Buyers of this group in the home region in 16 weeks. */
  people: number;
  /** Share of all buyers, 0 to 1. */
  share: number;
  /** What they usually pay, in dollars. */
  price: [low: number, high: number];
}
export interface FitLine {
  score: ScoreId;
  ours: number;
  wanted: number;
  weight: number;
  /** Points of Fit won or lost. */
  effect: number;
}
export interface Fit {
  /** 0 to 4, with one decimal. */
  value: number;
  lines: FitLine[];
}

type Wishes = Record<ScoreId, number>;

/** What a group wants when the game begins and in 2026. In between, wishes move in a straight line. */
interface Group extends Buyer {
  wants: { from: Wishes; to: Wishes };
  /** Share of all buyers, and what they usually pay, in 2007 and in 2020. */
  share: [then: number, later: number];
  price: { from: [low: number, high: number]; to: [low: number, high: number] };
}

/** Scores in this order: speed, screen, camera, battery, build, comfort, extras. */
type Row = [number, number, number, number, number, number, number];
const row = ([speed, screen, camera, battery, build, comfort, extras]: Row): Wishes => ({
  speed,
  screen,
  camera,
  battery,
  build,
  comfort,
  extras,
});

// prettier-ignore
const groups: Group[] = [
  {
    id: 'students', name: 'Students', face: 'Mina, 19',
    wish: 'Cheap, lasts all day, looks like mine.',
    weights: row([0.1, 0.12, 0.1, 0.25, 0.18, 0.2, 0.05]),
    wants: { from: row([42, 48, 28, 64, 56, 62, 46]), to: row([42, 44, 36, 66, 46, 60, 46]) },
    share: [0.1, 0.2],
    price: { from: [90, 180], to: [120, 280] },
  },
  {
    id: 'everyday', name: 'Everyday', face: 'Tom, 41',
    wish: 'Good value, no trouble, a decent camera.',
    weights: row([0.1, 0.15, 0.25, 0.2, 0.15, 0.1, 0.05]),
    wants: { from: row([60, 60, 62, 62, 60, 60, 58]), to: row([62, 62, 66, 66, 64, 56, 60]) },
    share: [0.4, 0.45],
    price: { from: [180, 300], to: [250, 550] },
  },
  {
    id: 'creators', name: 'Creators', face: 'Ayo, 27',
    wish: 'The best camera and a true screen.',
    weights: row([0.08, 0.24, 0.36, 0.08, 0.06, 0.04, 0.14]),
    wants: { from: row([66, 74, 88, 60, 66, 54, 62]), to: row([72, 78, 92, 64, 72, 48, 70]) },
    share: [0.05, 0.12],
    price: { from: [280, 420], to: [600, 1100] },
  },
  {
    id: 'power', name: 'Power users', face: 'Rhys, 23',
    wish: 'Fast, cool and smooth.',
    weights: row([0.36, 0.22, 0.05, 0.2, 0.05, 0.05, 0.07]),
    wants: { from: row([84, 72, 50, 66, 62, 52, 58]), to: row([86, 78, 58, 68, 66, 46, 66]) },
    share: [0.15, 0.1],
    price: { from: [350, 550], to: [700, 1300] },
  },
  {
    id: 'business', name: 'Business', face: 'Farah, 48',
    wish: 'Lasts all day, locks down, supported for years.',
    weights: row([0.08, 0.08, 0.05, 0.3, 0.2, 0.05, 0.24]),
    wants: { from: row([60, 60, 40, 66, 68, 56, 60]), to: row([64, 62, 50, 70, 72, 50, 70]) },
    share: [0.3, 0.13],
    price: { from: [300, 480], to: [450, 900] },
  },
];

export const buyers: Buyer[] = groups.map(({ id, name, face, wish, weights }) => ({
  id,
  name,
  face,
  wish,
  weights,
}));
export const buyerBy = (id: BuyerId) => buyers.find((b) => b.id === id)!;
const groupBy = (id: BuyerId) => groups.find((g) => g.id === id)!;

const WISHES_UNTIL = 2026;
const MARKET_UNTIL = 2020;
/** How far a year lies between 2007 and a later one, 0 to 1. */
const between = (year: number, until: number) =>
  Math.min(1, Math.max(0, (year - FIRST_YEAR) / (until - FIRST_YEAR)));
const mix = (from: number, to: number, at: number) => from + (to - from) * at;

/** The scores a group hopes for in a year, 0 to 100. Whole points, so they can be added up by hand. */
export function wishesOf(id: BuyerId, year: number): Wishes {
  const { from, to } = groupBy(id).wants;
  const at = between(year, WISHES_UNTIL);
  return Object.fromEntries(
    Object.entries(from).map(([score, wish]) => [
      score,
      Math.round(mix(wish, to[score as ScoreId], at)),
    ]),
  ) as Wishes;
}

/** Everybody who buys a phone in the home region in 16 weeks: up 20% a year until 2020, then 8%. */
export function peopleIn(year: number): number {
  const since = Math.max(0, year - FIRST_YEAR);
  const quick = Math.min(since, MARKET_UNTIL - FIRST_YEAR);
  return Math.round((1e6 * 1.2 ** quick * 1.08 ** (since - quick)) / 1000) * 1000;
}

/** Prices go on rising a little after 2020. */
const DEARER = 0.02;

export function marketOf(id: BuyerId, year: number): Market {
  const { share, price } = groupBy(id);
  const at = between(year, MARKET_UNTIL);
  const part = Math.round(mix(...share, at) * 1000) / 1000;
  const later = (1 + DEARER) ** Math.max(0, year - MARKET_UNTIL);
  const pay = (end: 0 | 1) => Math.round((mix(price.from[end], price.to[end], at) * later) / 5) * 5;
  return {
    people: Math.round(peopleIn(year) * part),
    share: part,
    price: [pay(0), pay(1)],
  };
}

/** Fit with every wish met exactly, and the most there is. */
const MET = 3;
const MOST = 4;
/** Points above a wish count for half as much as points below it, and only the first 20. */
const ABOVE = 0.05;
const BELOW = 0.1;
const NOTICED = 20;

/** How well seven scores suit a group in a year, with a line for each score. */
export function fitOf(scores: Record<ScoreId, number>, id: BuyerId, year: number): Fit {
  const { weights } = buyerBy(id);
  const wishes = wishesOf(id, year);
  const lines = (Object.keys(weights) as ScoreId[]).map((score): FitLine => {
    const [ours, wanted, weight] = [scores[score], wishes[score], weights[score]];
    const by = ours - wanted;
    const effect = weight * (by < 0 ? by * BELOW : Math.min(by, NOTICED) * ABOVE);
    return { score, ours, wanted, weight, effect };
  });
  const sum = MET + lines.reduce((all, line) => all + line.effect, 0);
  return { value: Math.round(Math.min(MOST, Math.max(0, sum)) * 10) / 10, lines };
}

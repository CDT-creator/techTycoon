import type { Facts, Figures, Reason, ScoreId } from '../../design/engineering';
import { money } from '../kit/format';
import { factsOf, figuresOf, type Phone, scoreIds, scoreNames } from './phones';
import { grumbles, mainFault, mainStrength } from './pointsOf';
import { grams, hours, mm, thousands, toTenth, type Units } from './spec';

/**
 * Two or three phones against each other, in words as well as numbers. Scores
 * judge a phone against others of its own year; raw figures do not.
 */
export interface Round {
  id: string;
  label: string;
  /** One for each phone, in order. */
  entries: {
    shown: string;
    /** Length of its bar, 0 to 1. */
    share: number;
    wins: boolean;
  }[];
  /** Who wins it and by how much, such as "Spire, by 22". */
  result: string;
}

/** Scores this close come down to taste. */
export const LEVEL = 2;

export function scoreRounds(phones: Phone[]): Round[] {
  const all = phones.map((p) => figuresOf(p.design));
  const round = (id: string, label: string, values: number[]): Round => {
    const top = Math.max(...values);
    const winners = values.map((v) => v >= top - LEVEL);
    const drawn = winners.every(Boolean);
    const rest = values.filter((_, i) => !winners[i]);
    return {
      id,
      label,
      entries: values.map((v, i) => ({
        shown: String(v),
        share: v / 100,
        wins: winners[i]! && !drawn,
      })),
      result: drawn
        ? 'Nothing in it'
        : winners.filter(Boolean).length > 1
          ? `${list(phones.filter((_, i) => winners[i]).map((p) => p.name))} are level`
          : `${phones[winners.indexOf(true)]!.name}, by ${top - Math.max(...rest)}`,
    };
  };
  return scoreIds.map((id) =>
    round(
      id,
      scoreNames[id],
      all.map((f) => f.scores[id].value),
    ),
  );
}

interface Measure {
  id: string;
  label: string;
  value(f: Facts, g: Figures): number;
  show(n: number, units: Units): string;
  /** Differences smaller than this, as shown, do not count. */
  step: number;
  /** "faster" and "as fast", for "2.4 times as fast" and "12% faster". */
  more?: [than: string, as: string];
  /** Less is better, said as a difference: "92 g lighter". */
  less?: string;
}

/** The mix of one-core and many-core speed that the engineering also uses. */
export function chipSpeed(f: Facts): number {
  return 0.6 * f.chip.single + 0.4 * f.chip.multi;
}
export function mainQuality(f: Facts): number {
  return Math.max(0, ...f.lenses.filter((l) => l.type === 'wide').map((l) => l.quality));
}

const MEASURES: Measure[] = [
  {
    id: 'chip',
    label: 'Chip speed',
    value: chipSpeed,
    show: (n) => `${precise(n)} points`,
    step: 0.1,
    more: ['faster', 'as fast'],
  },
  {
    id: 'graphics',
    label: 'Graphics',
    value: (f) => f.chip.graphics,
    show: (n) => `${precise(n)} points`,
    step: 0.1,
    more: ['faster', 'as fast'],
  },
  {
    id: 'camera',
    label: 'Main camera',
    value: mainQuality,
    show: (n) => `${precise(n)} points`,
    step: 0.1,
    more: ['better', 'as good'],
  },
  {
    id: 'hours',
    label: 'Battery life',
    value: (f) => toTenth(f.hours),
    show: (n) => hours(n),
    step: 0.1,
    more: ['longer', 'as long'],
  },
  {
    id: 'nits',
    label: 'Screen brightness',
    value: (f) => f.d.display.brightness,
    show: (n) => `${thousands(n)}\u00a0nits`,
    step: 1,
    more: ['brighter', 'as bright'],
  },
  {
    id: 'ppi',
    label: 'Screen sharpness',
    value: (f) => Math.round(f.screen.ppi),
    show: (n) => `${n} per inch`,
    step: 1,
    more: ['sharper', 'as sharp'],
  },
  {
    id: 'weight',
    label: 'Weight',
    value: (_, g) => g.weight,
    show: (n, units) => grams(n, units),
    step: 1,
    less: 'lighter',
  },
  {
    id: 'thickness',
    label: 'Thickness',
    value: (f) => f.body.thickness,
    show: (n, units) => mm(n, units),
    step: 0.05,
    less: 'thinner',
  },
  {
    id: 'cost',
    label: 'Cost to make',
    value: (_, g) => g.cost.total,
    show: (n) => money(n),
    step: 0.5,
    less: 'cheaper',
  },
];

const precise = (n: number) => (n < 10 ? String(Math.round(n * 10) / 10) : String(Math.round(n)));

/** The same phones by the tape measure, whatever year they are from. */
export function rawRounds(phones: Phone[], units: Units): Round[] {
  return MEASURES.map(({ id, label, value, show, step, more, less }) => {
    const values = phones.map((p) => value(factsOf(p.design), figuresOf(p.design)));
    const top = less ? Math.min(...values) : Math.max(...values);
    const winners = values.map((v) => Math.abs(v - top) < step);
    const drawn = winners.every(Boolean);
    const name = list(phones.filter((_, i) => winners[i]).map((p) => p.name));
    const rest = values.filter((_, i) => !winners[i]);
    const second = less ? Math.min(...rest) : Math.max(...rest);
    const words = less
      ? `${show(second - top, units)} ${less}`
      : top / second >= 1.95
        ? `${times(top / second)} ${more![1]}`
        : `${Math.max(1, Math.round((top / second - 1) * 100))}% ${more![0]}`;
    const longest = Math.max(...values, 1e-6);
    return {
      id,
      label,
      entries: values.map((v, i) => ({
        shown: show(v, units),
        share: v / longest,
        wins: winners[i]! && !drawn,
      })),
      result: drawn
        ? 'Nothing in it'
        : winners.filter(Boolean).length > 1
          ? `${name} are level`
          : `${name}, ${words}`,
    };
  });
}

const times = (n: number) =>
  n < 2.05 ? 'twice' : `${n < 10 ? Number(n.toFixed(1)) : Math.round(n)} times`;

/** "Spire", "Spire and Fifty" or "Spire, Fifty and Salon". */
export const list = (names: string[]) =>
  names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;

export const NUMBERS = [
  'none',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
];

/** Who wins how many: "Spire wins four of seven and Barbican wins two. One is level." */
export function tally(phones: Phone[], rounds: Round[]): string {
  const outright = rounds.filter((r) => r.entries.filter((e) => e.wins).length === 1);
  const wins = phones
    .map((p, i) => ({ name: p.name, won: outright.filter((r) => r.entries[i]!.wins).length }))
    .filter((w) => w.won > 0)
    .sort((a, b) => b.won - a.won);
  const level = rounds.length - outright.length;
  const [first, ...others] = wins;
  if (!first) return 'Nothing separates them on any count.';
  if (first.won === rounds.length) return `${first.name} wins all ${NUMBERS[first.won]}.`;
  const start = `${first.name} wins ${NUMBERS[first.won]} of ${NUMBERS[rounds.length]}`;
  const rest = others.map((w) => `${w.name} wins ${NUMBERS[w.won]}`);
  const end = level ? ` ${capital(NUMBERS[level]!)} ${level === 1 ? 'is' : 'are'} level.` : '';
  return `${list([start, ...rest])}.${end}`;
}
export const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);

// --------------------------------------------------------------------- reasons

/** Why one phone is so far ahead of another in one score. */
export interface Difference {
  id: ScoreId;
  /** "Spire is 25 points ahead of Barbican on battery." */
  title: string;
  reasons: { name: string; text: string }[];
}

const DULL = new Set(
  'the a an it its is are and of to in at for with so you by on as or than that this has phone phones most any'.split(
    ' ',
  ),
);
/** The words that say what a reason is about. Units count, numbers do not. */
const topic = (text: string) =>
  new Set(
    text
      .toLowerCase()
      .split(/[^a-z°]+/)
      .map((w) => w.replace(/s$/, ''))
      .filter((w) => w && !DULL.has(w)),
  );
function alike(a: string, b: string): number {
  const [x, y] = [topic(a), topic(b)];
  const shared = [...x].filter((w) => y.has(w)).length;
  return shared / Math.max(1, Math.min(x.size, y.size));
}
/** Share of words two reasons need in common to be about the same thing. */
const SAME_TOPIC = 0.28;

/**
 * Sets the reasons of two scores against each other and finds the pair that
 * makes the most of the difference.
 */
function decider(ahead: Reason[], behind: Reason[]): [Reason | undefined, Reason | undefined] {
  const match = (r: Reason, from: Reason[]) =>
    from
      .map((other) => ({ other, score: alike(r.text, other.text) }))
      .filter((m) => m.score >= SAME_TOPIC)
      .sort((a, b) => b.score - a.score)[0]?.other;
  const pairs: [Reason | undefined, Reason | undefined][] = [
    ...ahead.map((r): [Reason, Reason | undefined] => [r, match(r, behind)]),
    ...behind
      .filter((r) => r.effect < 0 && !match(r, ahead))
      .map((r): [undefined, Reason] => [undefined, r]),
  ];
  const gap = ([a, b]: (typeof pairs)[number]) => (a?.effect ?? 0) - (b?.effect ?? 0);
  return pairs.sort((p, q) => gap(q) - gap(p))[0]!;
}

/** The scores in which the phones are furthest apart, widest first. */
export function differences(phones: Phone[], most = 2): Difference[] {
  return scoreIds
    .map((id) => {
      const order = phones
        .map((p) => ({ name: p.name, score: figuresOf(p.design).scores[id] }))
        .sort((a, b) => b.score.value - a.score.value);
      const [ahead, behind] = [order[0]!, order[order.length - 1]!];
      return { id, ahead, behind, gap: ahead.score.value - behind.score.value };
    })
    .filter((d) => d.gap > 5)
    .sort((a, b) => b.gap - a.gap)
    .slice(0, most)
    .map(({ id, ahead, behind, gap }) => {
      const [good, other] = decider(ahead.score.reasons, behind.score.reasons);
      // What can be said for the weaker phone does not explain why it is behind.
      const bad = other && grumbles(other) ? other : mainFault(id, behind.score.reasons);
      return {
        id,
        title: `${ahead.name} is ${gap} points ahead of ${behind.name} ${forIts[id].on}.`,
        reasons: [
          { name: ahead.name, reason: good ?? mainStrength(ahead.score.reasons) },
          { name: behind.name, reason: bad },
        ].flatMap(({ name, reason }) => (reason ? [{ name, text: reason.text }] : [])),
      };
    });
}
/** Each score in the middle of a sentence: "ahead for its camera", "its camera". */
export const forIts: Record<ScoreId, { on: string; its: string }> = {
  speed: { on: 'for speed', its: 'its speed' },
  screen: { on: 'for its screen', its: 'its screen' },
  camera: { on: 'for its camera', its: 'its camera' },
  battery: { on: 'on battery', its: 'its battery' },
  build: { on: 'for how it is made', its: 'its build' },
  comfort: { on: 'for comfort', its: 'its comfort' },
  extras: { on: 'on extras', its: 'its extras' },
};

import { marketOf } from '../../design/buyers';
import type { Facts, ScoreId } from '../../design/engineering';
import { fitFor } from '../../design/suits';
import type { BuyerId, PhoneDesign } from '../../design/types';
import { factsOf, figuresOf } from '../../design/worked';
import type { Bug } from '../bugs';
import { rivalsOn } from '../../design/shops';
import { dateOn } from '../calendar';
import { heatPoints } from '../points';
import type { Neighbour } from '../price/rivals';
import { type Review, reviewOf } from '../review';
import { type Repeat, repeatOf } from '../trials/claims/result';
import type { Business, Product, ScoreParts, Topic } from '../types';
import { missingFrom } from '../verdict/boxPart';
import { colourName, type Mood, moodOf } from '../verdict/colours';
import { freshIn } from '../verdict/first';

/**
 * All that the four reviewers know about a phone on the day it comes out. What may be said is
 * decided by it, so a sentence cannot claim what is not so.
 */
export interface Story {
  design: PhoneDesign;
  product: Product;
  review: Review;
  facts: Facts;
  group: BuyerId;
  parts: ScoreParts;
  /** The phone was drawn for this year, and came out in this month. */
  year: number;
  month: number;
  /** 1 for the first phone of a company. */
  nth: number;
  /** The company opened in the year this phone came out. */
  young: boolean;
  maker: string;
  /** The phone before it, if there was one with a name of its own. */
  last: { name: string; parts: ScoreParts } | null;

  /** The score that falls furthest short, by how many points, and what that costs. */
  weak: { score: ScoreId; ours: number; wanted: number; short: number; effect: number };
  /** What these buyers ask for most is what falls short. */
  first: boolean;
  /** The score that wins most, if any stands above what was asked. */
  strong: ScoreId | null;

  /** What these buyers usually pay, in dollars. */
  purse: [low: number, high: number];
  /** Asked above fair, in whole per cent and in dollars. Below zero for less. */
  by: number;
  gap: number;
  below: Neighbour | undefined;
  above: Neighbour | undefined;
  /** A phone of another maker that came out not long before, and how many days before. */
  rival: { design: PhoneDesign; maker: string; days: number } | null;

  bugs: Bug[];
  /** It loses points to warmth. */
  hot: boolean;
  /** Degrees at the back, and the share of its speed that it keeps when it is warm. */
  skin: number;
  held: number;
  rounds: number;
  fault: string | null;
  /** A line of the box that a reviewer tried for himself, and how it went. */
  tried: Repeat | null;

  /** What a designer notices, for good and for ill. */
  good: Topic[];
  ill: Topic[];
  mood: Mood;
  /** The colour has a name of its own, and was not mixed by hand. */
  named: boolean;
  /** What people expect in the box and do not find there. */
  missing: string[];
  /** What nobody else sells that day. */
  fresh: string[];
}

/** What a phone that stays cool earns. */
const COOL = 0.5;

export type Company = Pick<Business, 'seed' | 'products' | 'opened'>;

export function storyOf(
  { seed, products, opened }: Company,
  product: Product,
  designs: readonly PhoneDesign[],
  design: PhoneDesign,
  maker: string,
): Story {
  const review = reviewOf(product, design);
  const facts = factsOf(design);
  const at = products.indexOf(product);
  const earlier = products[at - 1];
  const before = designs.find((d) => d.id === earlier?.design)?.name;
  const date = dateOn(opened, product.launched);
  const { lines } = fitFor(design, product.group);
  const worst = lines.reduce((a, b) => (b.effect < a.effect ? b : a));
  const best = lines.reduce((a, b) => (b.effect > a.effect ? b : a));
  const seen = review.parts.design.lines;
  const about = (sign: number) =>
    seen.flatMap((l) => (l.about && Math.sign(l.effect) === sign ? [l.about] : []));
  const missing = missingFrom(design);
  const { heat } = figuresOf(design);
  return {
    design,
    product,
    review,
    facts,
    group: product.group,
    parts: product.parts,
    year: product.year,
    month: date.month,
    nth: at + 1,
    young: date.year === opened,
    maker,
    last:
      earlier && before && before !== design.name ? { name: before, parts: earlier.parts } : null,
    weak: { ...worst, short: worst.wanted - worst.ours },
    first: worst.weight === Math.max(...lines.map((l) => l.weight)),
    strong: best.effect > 0 ? best.score : null,
    purse: marketOf(product.group, product.year).price,
    by: Math.round((product.price / product.fair - 1) * 100),
    gap: product.price - product.fair,
    below: review.below,
    above: review.above,
    rival: justOut(product),
    bugs: review.bugs,
    hot: heatPoints(heat) < COOL,
    skin: heat.skin,
    held: heat.held,
    rounds: product.rounds,
    fault: review.fault,
    tried: repeatOf(product, design, seed),
    good: about(1),
    // An empty place in the box costs what it would have won, and nothing more.
    ill: missing.length ? [...about(-1), 'contents'] : about(-1),
    mood: moodOf(design.back.colour),
    named: !/^(A |Grey$)/.test(colourName(design.back.colour)),
    missing,
    fresh: freshIn(design, product).map(({ what }) => what),
  };
}

/** So many days a phone is news. */
const NEWS = 45;
/** The day of the year of "04-02", near enough to count weeks with. */
const dayOf = (day: string) => (Number(day.slice(0, 2)) - 1) * 30.4 + Number(day.slice(3));

/** The last phone that came into the shops before this one, while people still talk about it. */
function justOut({ year, day }: Product): Story['rival'] {
  if (!day) return null;
  const [last] = rivalsOn({ year, day })
    .flatMap(({ design, company }) => {
      const days = Math.round(dayOf(day) - dayOf(design.day ?? '01-01'));
      return design.year === year && days > 0 && days <= NEWS
        ? [{ design, maker: company.name, days }]
        : [];
    })
    .sort((a, b) => a.days - b.days);
  return last ?? null;
}

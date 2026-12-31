import { yearToday } from '../../calendar';
import { priceOf } from '../../level';
import { addSums, book, spendable } from '../../money';
import type { Business, Cents, Product, Project } from '../../types';
import type { PhoneDesign } from '../../../design/types';
import { aheadOf } from '../../sale/ahead';
import { settledAtOnce } from '../../sale/week';
import type { Mistrust, OnTheBox, Reply } from '../types';
import {
  type Doubt,
  doubtIn,
  doubtOf,
  onLaunchDay,
  type Outcome,
  outcomeOf,
  overOf,
} from './doubt';
import { gainOf } from './gain';
import { claimsOf } from './kinds';
import { knownOf, proofOf } from './proof';

export * from './kinds';
export * from './proof';
export { boldness, gainOf, gainOfOne, uneasiness } from './gain';
export { type Doubt, doubtOf, type Outcome } from './doubt';

/** The box as it goes to the shops, with what its maker knew, and what a reviewer tried of it. */
export function boxAtLaunch(design: PhoneDesign, project: Project, seed: number): OnTheBox | null {
  const printed = claimsOf(design).map((claim) => ({
    ...claim,
    proof: proofOf(claim.value, knownOf(claim.kind, design, { project, seed })),
  }));
  return onLaunchDay(printed, gainOf(design, design.aim), design, seed);
}

/** What it costs to write to everybody who has bought one. */
const lettersOf = (business: Business): Cents => priceOf('sorry', yearToday(business));
const lasting = (a: Mistrust | undefined, b: Mistrust | null) =>
  !b ? a : !a || b.weight >= a.weight ? b : { ...a, launches: Math.max(a.launches, b.launches) };

/** A week in which somebody may have found out. The product with the sale already falling, or null. */
export function doubtedAfterWeek(
  product: Product,
  design: PhoneDesign,
  seed: number,
): Product | null {
  const kind = doubtIn(product, design, seed);
  const { claims, tally } = product;
  if (!kind || !claims) return null;
  return {
    ...product,
    claims: { ...claims, doubted: { kind, week: tally.weeks.length, reply: null } },
  };
}

/** One of the three answers to a doubt, with what it would come to. */
export interface ReplyCard {
  id: Reply;
  /** Paid at once. */
  money: Cents;
  /** Money in less every cost of the whole sale, and phones still to be sold. */
  profit: Cents;
  sold: number;
  back: number;
  mended: number;
  fans: number;
  mistrust: Mistrust | null;
  /** Only when insisting: the same if the box was wrong. The other figures say what happens if it was right. */
  wrong?: Omit<ReplyCard, 'id' | 'wrong'>;
  /** Neither the company nor the bank has the money for it. */
  short: boolean;
}
const REPLIES: readonly Reply[] = ['own', 'silent', 'insist'];

/** What there is to say about a doubted claim: who says what, and three answers. */
export interface DoubtSheet extends Doubt {
  product: Product;
  /** How the sale would have ended if nobody had said a word. */
  before: { profit: Cents; sold: number };
  answers: ReplyCard[];
}
export function doubtSheet(business: Business, design: PhoneDesign): DoubtSheet | null {
  const product = business.products.find((p) => p.design === design.id);
  const doubt = product && doubtOf(product, design, business.seed);
  if (!doubt) return null;
  const purse = spendable(business, yearToday(business));
  const cardOf = (reply: Reply, right: boolean): Omit<ReplyCard, 'id' | 'wrong'> => {
    const { hurt, money, mistrust } = outcomeOf(reply, doubt, product, lettersOf(business), right);
    const end = aheadOf({ ...product, hurt });
    const { back, mended, fans } = hurt;
    return {
      money,
      profit: end.profit - money,
      sold: end.sold,
      back,
      mended,
      fans,
      mistrust,
      short: money > purse,
    };
  };
  const { hurt: _hurt, ...untouched } = product;
  const { profit, sold } = aheadOf(untouched);
  return {
    ...doubt,
    product,
    before: { profit, sold },
    answers: REPLIES.map((id) => ({
      id,
      ...cardOf(id, true),
      ...(id === 'insist' && { wrong: cardOf(id, false) }),
    })),
  };
}

/** The maker has spoken. Null when nobody asked, or when it was answered. */
export function replyTo(
  business: Business,
  design: PhoneDesign,
  reply: Reply,
): { business: Business; outcome: Outcome; right: boolean } | null {
  const product = business.products.find((p) => p.design === design.id);
  const doubt = product && doubtOf(product, design, business.seed);
  if (!product || !doubt || product.claims?.doubted?.reply) return null;
  const right = overOf(doubt.claim, design, business.seed) === 0;
  const outcome = outcomeOf(reply, doubt, product, lettersOf(business), right);
  if (outcome.money > spendable(business, yearToday(business))) return null;
  const { tally, sums: settled } = settledAtOnce(product, product.tally, outcome.hurt);
  const sums = { ...settled, sorry: -outcome.money };
  const answered: Product = {
    ...product,
    hurt: outcome.hurt,
    tally,
    claims: { ...product.claims!, doubted: { ...product.claims!.doubted!, reply } },
    sums: addSums(product.sums, sums),
  };
  const mistrust = lasting(business.mistrust, outcome.mistrust);
  return {
    business: {
      ...business,
      money: book(business, sums, design.id),
      fans: Math.max(0, business.fans + tally.fans - product.tally.fans),
      products: business.products.map((p) => (p === product ? answered : p)),
      ...(mistrust && { mistrust }),
    },
    outcome,
    right,
  };
}

/** Shops and reviewers have looked twice at one more phone. */
export function oneLaunchLess({ mistrust, ...business }: Business): Business {
  if (!mistrust || mistrust.launches <= 1) return business;
  return { ...business, mistrust: { ...mistrust, launches: mistrust.launches - 1 } };
}

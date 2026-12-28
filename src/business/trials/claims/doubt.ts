import type { PhoneDesign } from '../../../design/types';
import { luck } from '../../luck';
import { soldBy } from '../../sale/week';
import type { Cents, Product } from '../../types';
import type { Claim, ClaimKind, Hurt, Mistrust, OnTheBox, PrintedClaim, Reply } from '../types';
import { boldness } from './gain';
import { kinds } from './kinds';

/** A tape measure is no finer than this. Nobody can prove a smaller lie. */
const FINE = 0.03;
/** As far as a lie can go before everybody only laughs. */
const FURTHEST = 3;

/** How far a claim lies beyond what the phone does: 0.1 is a tenth, 0 is not at all. */
export function overOf(claim: Claim, design: PhoneDesign, seed: number): number {
  const truth = kinds[claim.kind].truth(design, seed);
  const over = (claim.value - truth) / Math.max(truth, claim.value * 0.25);
  return over <= FINE ? 0 : Math.min(FURTHEST, over);
}

/** How soon people find out: the bolder the lie, and the more of them there are, the sooner. */
const FOUND = { chance: 0.52, bold: 1.7, most: 0.8 };
/** Phones a week that make one ordinary crowd. */
const CROWD = 1500;
/** Now and then somebody doubts what is true, when nobody has a film of it. */
const WRONGLY = 0.012;

const crowdOf = (sold: number) => Math.min(2.2, Math.max(0.3, Math.sqrt(sold / CROWD)));
/** The chance that a claim is doubted in a week with so many sales. */
export function chanceOf(over: number, proof: PrintedClaim['proof'], sold: number): number {
  const crowd = crowdOf(sold);
  if (over) return Math.min(FOUND.most, FOUND.chance * over ** FOUND.bold * crowd);
  return proof === 'proved' ? 0 : WRONGLY * crowd;
}

/** Share of the launches at which a reviewer tries something that stands on the box. */
const TRIED = 0.55;
/** A reviewer with a tape measure sees a lie sooner than a buyer does. */
const SHARP = 1.5;

/** What the reviewers make of the box on launch day. Null for a phone without claims. */
export function onLaunchDay(
  printed: PrintedClaim[],
  gain: number,
  design: PhoneDesign,
  seed: number,
): OnTheBox | null {
  if (!printed.length) return null;
  // They try the boldest line, because that is what their readers ask about.
  const boldest = printed.reduce((a, b) =>
    boldness(b, design.year) > boldness(a, design.year) ? b : a,
  );
  const roll = (what: string) => luck(seed, design.id, 'claim', what);
  const over = overOf(boldest, design, seed);
  const tried = roll('tried') < TRIED && (!over || roll('sharp') < over * SHARP);
  return {
    printed,
    gain,
    repeated: tried ? boldest.kind : null,
    doubted: tried && over ? { kind: boldest.kind, week: 0, reply: null } : null,
  };
}

/** Who doubts what after another week in the shops, if anybody does. One such story is enough. */
export function doubtIn(product: Product, design: PhoneDesign, seed: number): ClaimKind | null {
  const { claims, tally } = product;
  if (!claims || claims.doubted) return null;
  const sold = tally.weeks.at(-1) ?? 0;
  const week = tally.weeks.length;
  const found = claims.printed.find(({ kind, value, proof }) => {
    const over = overOf({ kind, value }, design, seed);
    // What a reviewer has shown to hold, nobody doubts any more.
    const seen = claims.repeated === kind ? 'proved' : proof;
    return luck(seed, design.id, 'doubt', kind, week) < chanceOf(over, seen, sold);
  });
  return found?.kind ?? null;
}

/** Everything about a doubted claim that can be known before an answer is given. */
export interface Doubt {
  claim: PrintedClaim;
  week: number;
  /** What the one with the tape measure says that it really does. */
  says: number;
}
export function doubtOf({ claims }: Product, design: PhoneDesign, seed: number): Doubt | null {
  const doubted = claims?.doubted;
  const claim = doubted && claims!.printed.find((c) => c.kind === doubted.kind);
  if (!claim) return null;
  const { truth, step } = kinds[claim.kind];
  const lies = overOf(claim, design, seed) > 0;
  // Somebody who is wrong measured badly. Nobody can tell from the figure which of the two it is.
  const badly = claim.value * (0.6 + 0.32 * luck(seed, design.id, 'badly', claim.kind));
  const says = lies ? truth(design, seed) : badly;
  return {
    claim,
    week: doubted.week,
    says: Number((Math.floor(says / step + 1e-6) * step).toFixed(1)),
  };
}

/** What an answer does to the sale, to the money and to the next phones. */
export interface Outcome {
  hurt: Hurt;
  /** Stickers and letters. */
  money: Cents;
  mistrust: Mistrust | null;
}
/** One sticker over the claim, for every phone that nobody has bought yet. */
const STICKER: Cents = 120;

/**
 * The outcome of one answer. `right` says whether the box was right after all. Only insisting depends
 * on it, so owning up and silence can be written down before anybody knows.
 */
export function outcomeOf(
  reply: Reply,
  { claim, week, says }: Doubt,
  product: Product,
  letters: Cents,
  right: boolean,
): Outcome {
  const over = Math.min(FURTHEST, claim.value / Math.max(says, claim.value * 0.25) - 1);
  const fall = Math.min(0.48, 0.14 + 0.26 * over);
  const sold = soldBy(product.tally);
  const back = sold * Math.min(0.08, 0.015 + 0.025 * over);
  const fans = sold * Math.min(0.09, 0.012 + 0.03 * over);
  const some = (n: number) => Math.round(n);
  const base = { after: week, mended: 0 };
  switch (reply) {
    case 'own':
      return {
        hurt: {
          ...base,
          keep: 1 - fall * 0.5,
          fades: 1,
          back: some(back * 0.5),
          mended: some(sold * 0.02),
          fans: some(fans * 0.3),
        },
        money: letters + (product.tally.stock + (product.coming?.units ?? 0)) * STICKER,
        mistrust: { launches: 1, weight: 0.5 },
      };
    case 'silent':
      return {
        hurt: { ...base, keep: 1 - fall, fades: 0.97, back: some(back), fans: some(fans) },
        money: 0,
        mistrust: { launches: 2, weight: 1 },
      };
    case 'insist':
      return right
        ? {
            // Somebody films it again, and it holds.
            hurt: { ...base, keep: 1, fades: 1, back: 0, fans: -some(sold * 0.005) },
            money: 0,
            mistrust: null,
          }
        : {
            hurt: {
              ...base,
              keep: 1 - Math.min(0.85, fall * 1.6),
              fades: 0.94,
              back: some(back * 2),
              fans: some(fans * 2.2),
            },
            money: 0,
            mistrust: { launches: 2, weight: 1.6 },
          };
  }
}

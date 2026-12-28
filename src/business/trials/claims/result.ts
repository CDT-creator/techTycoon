import type { PhoneDesign } from '../../../design/types';
import { whole } from '../../rounding';
import { type Ahead, aheadOf } from '../../sale/ahead';
import { newTally } from '../../sale/week';
import type { Cents, Product } from '../../types';
import type { Claim, PrintedClaim, Reply } from '../types';
import { doubtOf } from './doubt';
import { claimFigure, claimLine, kinds } from './kinds';

/** What the lines on a box gained for a phone, and what they cost it. */
export interface ClaimResult {
  lines: (PrintedClaim & { line: string })[];
  /** Phones sold because of them, by the end of the sale, and what they brought. */
  phones: number;
  gained: Cents;
  /** Null while nobody has said a word against them. */
  doubted: {
    line: string;
    week: number;
    /** What the one with the tape measure says. */
    says: string;
    reply: Reply | null;
    /** What it cost: buyers who stayed away, phones that came back, and stickers. */
    cost: Cents;
  } | null;
}
/** Null for a phone whose box said nothing. While it is on sale, what is still to come is counted in. */
export function claimResult(
  product: Product,
  design: PhoneDesign,
  seed: number,
): ClaimResult | null {
  const { claims } = product;
  if (!claims) return null;
  const { hurt: _hurt, ...calm } = product;
  const quiet = { ...calm, demand: whole(product.demand / (1 + claims.gain)) };
  const [as, without, unhurt] = [product, quiet, calm].map((p) => aheadOf(replayed(p))) as [
    Ahead,
    Ahead,
    Ahead,
  ];
  const doubt = doubtOf(product, design, seed);
  const lineOf = (claim: Claim) => claimLine(claim, design);
  return {
    lines: claims.printed.map((claim) => ({ ...claim, line: lineOf(claim) })),
    phones: unhurt.sold - without.sold,
    gained: unhurt.profit - without.profit,
    doubted: doubt && {
      line: lineOf(doubt.claim),
      week: doubt.week,
      says: claimFigure({ kind: doubt.claim.kind, value: doubt.says }),
      reply: claims.doubted!.reply,
      cost: unhurt.profit - as.profit - (product.sums.sorry ?? 0),
    },
  };
}

/** The same sale before its first week, as if every phone that was made had been there from the start. */
export const replayed = (product: Product): Product => ({
  ...product,
  closed: null,
  coming: null,
  sums: {},
  tally: newTally(product.made + (product.coming?.units ?? 0)),
});

/** What a reviewer found who tried a line of the box on launch day. */
export interface Repeat extends Claim {
  line: string;
  /** What stood on the box, and what the phone did. */
  figure: string;
  says: string;
  held: boolean;
  proof: PrintedClaim['proof'];
}
/** For the reviewers on launch day. Null when none of them tried anything. */
export function repeatOf(product: Product, design: PhoneDesign, seed: number): Repeat | null {
  const { claims } = product;
  const claim = claims?.repeated && claims.printed.find((c) => c.kind === claims.repeated);
  if (!claim) return null;
  const held = claims.doubted?.week !== 0;
  const truth = kinds[claim.kind].truth(design, seed);
  return {
    ...claim,
    line: claimLine(claim, design),
    figure: claimFigure(claim),
    says: claimFigure({ kind: claim.kind, value: held ? claim.value : truth }),
    held,
  };
}

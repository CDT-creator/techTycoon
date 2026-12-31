import { newParts } from '../../design/newParts';
import { template } from '../../design/templates';
import type { PhoneDesign } from '../../design/types';
import { figuresOf } from '../../design/worked';
import { drawBugs, stillIn } from '../bugs';
import { between, luck } from '../luck';
import { whole, within } from '../rounding';
import type { BugPile, Range } from '../types';
import type { TroubleId } from './troubles/kinds';

/**
 * How many bugs there are. The first round in the lab finds and names four in a plain phone, and
 * four more stay hidden. On plan, those with a name are mended. In a rush they are not. Every
 * further round finds about half of what hides.
 */
const PLAIN = 4;
/** What the features of a phone are to the bugs in it, beside the middle phone of its year. */
const BY_FEATURES = 0.5;
/** What each part adds that nobody has built with before. */
const BY_NEW_PART = 0.08;
const EXTENT = { min: 0.5, max: 1.75 };
/** The fewest days that features are measured against. Early phones had next to none. */
const LEAST_DAYS = 16;

/**
 * How many more phones come back because of their features than of the middle phone of the year, as
 * a share. The sheet of the lab shows both figures before anybody signs.
 */
export const wearOf = (design: PhoneDesign) =>
  Number(
    (
      figuresOf(design).work.faults - figuresOf(template(design.year, 'middle')).work.faults
    ).toFixed(4),
  );

/** How much there is to go wrong in a phone: 1 for an ordinary one with proven parts. */
export function tangleOf(design: PhoneDesign): number {
  const usual = figuresOf(template(design.year, 'middle')).work.days;
  const more = (figuresOf(design).work.days - usual) / Math.max(usual, LEAST_DAYS);
  const tangle = 1 + BY_FEATURES * more + BY_NEW_PART * newParts(design).length;
  return within(tangle, EXTENT.min, EXTENT.max);
}

/** Bugs the first round is expected to find, and as many again that it is not. */
const usualBugs = (design: PhoneDesign) => whole(PLAIN * tangleOf(design));

/** What is left hidden after another round. */
const afterRound = (hidden: number, round: number) =>
  round === 2 ? whole(hidden / 2) : Math.floor(hidden / 2);

/** What anybody can say about the hidden bugs of a phone once it has been in the lab. */
export function hiddenAtFirst(design: PhoneDesign): Range {
  const usual = usualBugs(design);
  const spread = Math.max(1, whole(usual / 2));
  return { low: usual - spread, middle: usual, high: usual + spread };
}

/** The first round: some bugs get a name, and the rest are there all the same. */
export function firstRound(design: PhoneDesign, seed: number, trouble?: TroubleId): BugPile {
  const usual = usualBugs(design);
  const guess = hiddenAtFirst(design);
  const hidden = between(luck(seed, design.id, 'hidden'), guess.low, guess.high);
  const all = drawBugs(design, seed, usual + hidden, trouble);
  return { open: all.slice(0, usual), hidden: all.slice(usual), mended: 0, guess };
}

const guessAfter = ({ low, middle, high }: Range, round: number): Range => ({
  low: afterRound(low, round),
  middle: afterRound(middle, round),
  high: afterRound(high, round),
});

/** Another round: what was known is mended, and about half of the rest is found. */
export function nextRound({ open, hidden, mended, guess }: BugPile, round: number): BugPile {
  const found = hidden.length - afterRound(hidden.length, round);
  return {
    open: hidden.slice(0, found),
    hidden: hidden.slice(found),
    mended: mended + open.length,
    guess: guessAfter(guess, round),
  };
}

/** What another round is expected to leave, before anybody pays for it. */
export const guessNext = ({ guess }: BugPile, round: number) => guessAfter(guess, round);

/** The bugs with a name are mended in the days there are. */
export const mendedPile = (pile: BugPile): BugPile => ({
  ...pile,
  open: [],
  mended: pile.mended + pile.open.length,
});

/** So many fewer are hidden, whatever the number was, so the truth stays inside the range. */
export function guessWithout({ low, middle, high }: Range, gone: number): Range {
  const less = (n: number) => Math.max(0, n - gone);
  return { low: less(low), middle: less(middle), high: less(high) };
}
/** After a change to the phone itself: bugs of what is no longer in it have gone with it. */
export function pileAfter(pile: BugPile, design: PhoneDesign): BugPile {
  const hidden = stillIn(pile.hidden, design);
  const guess = guessWithout(pile.guess, pile.hidden.length - hidden.length);
  return { ...pile, open: stillIn(pile.open, design), hidden, guess };
}

/** Before the first round nobody has looked. */
export const noBugs = (design: PhoneDesign): BugPile => ({
  open: [],
  hidden: [],
  mended: 0,
  guess: hiddenAtFirst(design),
});

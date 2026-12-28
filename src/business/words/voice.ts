import type { Story } from './story';

/**
 * How a paper writes. Its sentences lie in banks, each with holes such as `{price}` that `slots.ts`
 * fills. For one phone the paper says which banks its headline and each of its sentences come out
 * of, and `reviews.ts` draws them, so that nothing comes back before everything has been said.
 */
export type Saying = string | readonly [when: (s: Story) => boolean, text: string];
export type Bank = readonly Saying[];

/** From what part of its points a phone is called what. */
export type Band = 'top' | 'good' | 'fair' | 'weak' | 'poor';
export type Banks = Readonly<Record<Band, Bank>>;

const BANDS = ['top', 'good', 'fair', 'weak'] as const;
/** The first band whose least points a phone reaches. */
export const bandOf = (points: number, least: readonly [number, number, number, number]): Band =>
  BANDS.find((_, i) => points >= least[i]!) ?? 'poor';

export interface Plan {
  headline: Bank;
  /** One sentence, or two that belong together, out of each, in this order. */
  text: Bank[];
}

/**
 * A number from 0 up to 1 for each question, always the same for the same phone. With it a paper chooses
 * what to talk about where it has more to say than there is room for.
 */
export type Roll = (question: string) => number;
export type Voice = (s: Story, roll: Roll) => Plan;

/** What may be said out of some banks at once, those with nothing to say left out. */
export const together = (...banks: (Bank | false | undefined)[]): Bank =>
  banks.flatMap((bank) => bank || []);

export const mayBeSaid = (saying: Saying, s: Story) =>
  typeof saying === 'string' || saying[0](s) ? textOf(saying) : null;
export const textOf = (saying: Saying) => (typeof saying === 'string' ? saying : saying[1]);

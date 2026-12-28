/**
 * Everything that is left to chance. An answer follows from the company, the phone and the
 * question, never from a clock: opening a copy and trying again meets the same luck, so there is
 * nothing to win by going back except a better decision.
 */

/** A number from 0 up to 1, always the same for the same question. */
export function luck(seed: number, ...question: (string | number)[]): number {
  let h = 0x811c9dc5 ^ seed;
  for (const c of question.join('|')) h = Math.imul(h ^ c.codePointAt(0)!, 0x01000193);
  // Without this stir, questions that differ in one letter would get answers that lie close.
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 2 ** 32;
}

/** A whole number from `low` to `high`, both included. */
export const between = (roll: number, low: number, high: number) =>
  low + Math.min(high - low, Math.floor(roll * (high - low + 1)));

/** Puts a list in an order that chance decides, heavy ones more often in front. */
export function shuffled<T>(
  list: readonly T[],
  roll: (item: T) => number,
  weigh: (item: T) => number = () => 1,
) {
  return list
    .map((item) => ({ item, at: roll(item) ** (1 / Math.max(weigh(item), 0.01)) }))
    .sort((a, b) => b.at - a.at)
    .map(({ item }) => item);
}

/** One out of a list, each as likely as its weight. */
export function drawn<T extends { weight: number }>(list: readonly T[], roll: number): T | null {
  let left = roll * list.reduce((sum, { weight }) => sum + weight, 0);
  return list.find(({ weight }) => (left -= weight) < 0) ?? list.at(-1) ?? null;
}

/** A new company's own number. */
export const newSeed = () => Math.floor(Math.random() * 2 ** 31);

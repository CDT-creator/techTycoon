/** Chance, from a source of numbers between 0 and 1, so a surprise can be repeated in a test. */
export interface Dice {
  next: () => number;
  /** True this often. */
  often(chance: number): boolean;
  between(low: number, high: number): number;
  one<T>(list: readonly T[]): T;
  /** One of the values, each as likely as its weight. */
  weighted<T>(list: readonly (readonly [T, number])[]): T;
  /** One of a list that runs from plain to fine: -1 leans to its start, 1 to its end. */
  leaning<T>(list: readonly T[], lean: number): T;
}

export function diceFrom(next: () => number): Dice {
  const one = <T>(list: readonly T[]): T =>
    list[Math.min(list.length - 1, Math.floor(next() * list.length))]!;
  return {
    next,
    one,
    often: (chance) => next() < chance,
    between: (low, high) => low + next() * (high - low),
    weighted: <T>(list: readonly (readonly [T, number])[]): T => {
      let at = next() * list.reduce((sum, [, weight]) => sum + weight, 0);
      for (const [value, weight] of list) if ((at -= weight) < 0) return value;
      return list[list.length - 1]![0];
    },
    leaning: <T>(list: readonly T[], lean: number): T =>
      list[Math.min(list.length - 1, Math.floor(next() ** (4 ** -lean) * list.length))]!,
  };
}

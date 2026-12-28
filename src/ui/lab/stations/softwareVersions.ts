/** App makers support the current version and the two before it. */
export const APPS_REACH_BACK = 2;

/** Dollars a month to keep one phone in use supported, and the share of owners who leave each month. */
const UPKEEP = 0.1;
const LEAVE = 0.03;
/** Days one engineer needs to fit a new version to one phone. */
export const DAYS = { least: 15, most: 30 };

/** What a promise costs after the launch, for so many phones sold at once. */
export function upkeepOf(years: number, sold: number): number {
  let dollars = 0;
  for (let month = 1; month <= years * 12; month++) dollars += sold * (1 - LEAVE) ** month * UPKEEP;
  return dollars;
}
/** Share of the owners who still use a phone after some years. */
export const stillInUse = (years: number) => (1 - LEAVE) ** (years * 12);

const WORDS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven'];
/** Years of support people are used to, for a line under the dial. */
export function usualPromise(usual: number): string {
  const years = Math.min(WORDS.length, Math.max(1, Math.round(usual)));
  return `${WORDS[years - 1]} year${years > 1 ? 's' : ''}`;
}

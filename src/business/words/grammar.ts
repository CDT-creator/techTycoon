/** The small words of the reviews: numbers as people say them, and holes in a sentence to fill. */

// prettier-ignore
const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
// prettier-ignore
const ORDINALS = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'];

/** "Four", up to twenty. After that a number is easier to read in figures. */
export const count = (n: number) => NUMBERS[n] ?? String(n);
/** "Second", and later "14th". */
export function ordinal(n: number): string {
  const teens = n % 100 > 10 && n % 100 < 14;
  const end = teens ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
  return ORDINALS[n] ?? `${n}${end}`;
}
/** Hours as somebody without a stopwatch would give them: "four and a half hours". */
export function roughly(hours: number): string {
  const halves = Math.round(hours * 2);
  const [whole, half] = [Math.floor(halves / 2), halves % 2];
  if (!whole) return 'half an hour';
  if (half) return `${count(whole)} and a half hours`;
  return whole === 1 ? 'an hour' : `${count(whole)} hours`;
}
export const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
/** "the 5 MP autofocus main camera", from what stood at the start of a sentence. */
export const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

export type Slots = Readonly<Record<string, string>>;
const HOLE = /\{(\w+)\}/g;

/** Every hole that a sentence has, by name. */
export const holesIn = (text: string) => [...text.matchAll(HOLE)].map(([, hole]) => hole!);

/** Puts the words in. A name that ends in a full stop of its own gets no second one. */
export const fill = (text: string, slots: Slots) =>
  text.replace(HOLE, (_, hole: string) => slots[hole] ?? '').replace(/([.!?])\.(?=\s|$)/g, '$1');

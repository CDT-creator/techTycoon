import type { Cents, Range } from '../../../business';
import { measure, money } from '../../kit';
import { dollars } from '../costs';

/** A guess never pretends to be exact: 9,901 phones are "9,900", and 743 are "740". */
export const roundly = (n: number) => {
  const step = Math.abs(n) >= 1000 ? 100 : 10;
  return Math.round(n / step) * step;
};
export const crowd = (n: number) => measure(roundly(n));
export const crowds = ({ low, high }: Pick<Range, 'low' | 'high'>) =>
  `${crowd(low)} to ${crowd(high)}`;

/** A sum that is only expected, to the nearest thousand. */
export const about = (cents: Cents) => dollars(Math.round(cents / 100_000) * 100_000);
/** An amount for one phone, to the cent where it has any: "$48", "$71.87". */
export const each = (cents: Cents) => money(cents / 100).replace(/\.00$/, '');
export const marks = (n: number) => n.toFixed(1);
export const percent = (share: number) => `${Math.round(share * 100)}%`;

/** What something that is being tried does to a figure, if it is enough to speak of. */
export function changed(
  is: number,
  was: number | undefined,
  text: (n: number) => string,
  step: number,
) {
  const by = was === undefined ? 0 : is - was;
  if (Math.abs(by) < step) return {};
  return {
    change: `${by > 0 ? '+' : '\u2212'}${text(Math.abs(by))}`,
    tone: by > 0 ? ('good' as const) : ('bad' as const),
  };
}

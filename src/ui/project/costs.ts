import type { Cents } from '../../business';

/** Whole cents as dollars to the last one: "$40,000". Large sums keep their thousands, so that a small bill shows. */
export const dollars = (cents: Cents): string => {
  const whole = Math.round(Math.abs(cents) / 100).toLocaleString('en-GB');
  return `${cents < 0 && whole !== '0' ? '\u2212' : ''}$${whole}`;
};

/** What an answer does to the launch day: "+6 days", "−10 days", "No delay". */
export const daysText = (days: number): string => {
  if (!days) return 'No delay';
  const size = Math.abs(days);
  return `${days > 0 ? '+' : '\u2212'}${size} ${size === 1 ? 'day' : 'days'}`;
};

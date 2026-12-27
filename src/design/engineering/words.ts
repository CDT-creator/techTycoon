import type { Cooling, Lens } from '../catalog/types';
import { round } from './maths';

export const NBSP = '\u00a0';
export const thousands = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');
export const mm = (n: number) => `${round(n, 1)}${NBSP}mm`;
export const grams = (n: number) => `${round(n)}${NBSP}g`;
export const mAh = (n: number) => `${thousands(n)}${NBSP}mAh`;
export const watts = (n: number) => `${n}${NBSP}W`;
export const percent = (n: number) => `${Math.round(n * 100)}%`;
/** "512 MB", "8 GB", "1 TB". The only place that writes an amount of memory. */
export function gigabytes(n: number): string {
  if (n < 1) return `${round(n * 1024)}${NBSP}MB`;
  return n < 1024 ? `${round(n, 1)}${NBSP}GB` : `${round(n / 1024, 1)}${NBSP}TB`;
}
export const hoursOf = (n: number) =>
  `${Math.max(1, Math.round(n))} hour${Math.round(n) > 1 ? 's' : ''}`;
/** A catalogue name in the middle of a sentence: "Flexible OLED" but "IPS LCD". */
export const inline = (name: string) =>
  /^[A-Z][A-Z0-9]/.test(name) ? name : name[0]!.toLowerCase() + name.slice(1);
export const article = (noun: string) => `${/^[aeiou]/i.test(noun) ? 'an' : 'a'} ${noun}`;
export const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);

/** "50 MP ultrawide" can stand alone, "12 MP 2x zoom" needs the word lens after it. */
export const lensName = (l: Lens) =>
  /(ultrawide|periscope|sensor|scanner|microscope)$/.test(l.name)
    ? inline(l.name)
    : `${inline(l.name)} lens`;
/** "A heat pipe", but just "graphene film". */
export const coolingName = (c: Cooling) =>
  ['foil', 'graphiteStack', 'graphene'].includes(c.id) ? inline(c.name) : article(inline(c.name));

/** Picks the text of the first step the number reaches. Best step first. */
export function say(n: number, ...steps: [least: number, text: string][]): string {
  return (steps.find(([least]) => n >= least) ?? steps[steps.length - 1]!)[1];
}

const INCH = 25.4;
const OUNCE = 28.35;
/**
 * The same sentence for a player who reads inches and ounces. Every length and weight in these
 * rules is written as a number, a space that does not break and its unit, so they can be found.
 */
export const imperial = (text: string) =>
  text.replace(/(\d+(?:\.\d+)?)\u00a0(mm|g)\b/g, (_, n: string, unit: string) =>
    unit === 'g'
      ? `${round(Number(n) / OUNCE, 1)}${NBSP}oz`
      : `${round(Number(n) / INCH, 2)}${NBSP}in`,
  );

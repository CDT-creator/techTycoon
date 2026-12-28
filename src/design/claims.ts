import type { Shelves } from './days';
import { rivalsOn } from './shops';
import type { Claim, ClaimKind } from './types';

const NBSP = '\u00a0';
const count = (n: number) => n.toLocaleString('en-GB');

/** The words of what a box claims, as they are printed on it, and the figure alone. */
const WORDS: Record<ClaimKind, { line(value: number): string; figure(value: number): string }> = {
  fall: {
    line: (m) => `Survives a fall of ${m.toFixed(1)}${NBSP}m`,
    figure: (m) => `${m.toFixed(1)}${NBSP}m`,
  },
  water: {
    line: (minutes) => `${count(minutes)} minutes under a metre of water`,
    figure: (minutes) => `${count(minutes)}${NBSP}min`,
  },
  hours: {
    line: (h) => `${h} hours of use on one charge`,
    figure: (h) => `${h}${NBSP}h`,
  },
  plugs: {
    line: (k) => `Takes its plug ${count(k * 1000)} times`,
    figure: (k) => count(k * 1000),
  },
  nits: {
    line: (n) => `A screen of ${count(n)}${NBSP}nits`,
    figure: (n) => `${count(n)}${NBSP}nits`,
  },
};
export const claimFigure = ({ kind, value }: Claim) => WORDS[kind].figure(value);

/**
 * The line as it is printed on the box of a phone. A screen brighter than every other says so, going by the
 * shops of the day on which the phone was drawn: a design is its own shelves.
 */
export function claimLine({ kind, value }: Claim, drawn: Shelves): string {
  if (kind === 'nits' && rivalsOn(drawn).every((r) => r.design.display.brightness < value))
    return `The brightest screen of ${drawn.year}`;
  return WORDS[kind].line(value);
}

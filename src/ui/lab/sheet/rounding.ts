import type { unitsFor } from '../../design/units';

/**
 * Rounded figures that still add up. Whoever does the sum on the page gets what the page
 * says, to the last digit.
 */

/** Free of the dust that comes of counting in steps. */
const clean = (n: number) => Number(n.toFixed(4));
export const inSteps = (n: number, step: number) => clean(Math.round(n / step) * step);

/** The parts of a sum in whole steps. What rounding loses goes to those nearest to the next step. */
export function addUp(parts: number[], step: number): number[] {
  const exact = parts.map((n) => clean(n / step));
  const down = exact.map(Math.floor);
  const total = (list: number[]) => list.reduce((a, b) => a + b, 0);
  const lost = Math.round(total(exact)) - total(down);
  const nearest = exact
    .map((n, i) => ({ i, left: n - down[i]! }))
    .sort((a, b) => b.left - a.left)
    .slice(0, lost)
    .map(({ i }) => i);
  return down.map((n, i) => clean((n + (nearest.includes(i) ? 1 : 0)) * step));
}

/** What is needed beside what there is. Too much never looks as if it just fitted. */
export function sidesOf(need: number, have: number, step: number): [need: number, have: number] {
  const [a, b] = [inSteps(need, step), inSteps(have, step)];
  return need > have + step / 100 && a <= b ? [clean(b + step), b] : [a, b];
}

/** The least that is written of a weight and a thickness, in grams and millimetres. */
export const finest = (u: ReturnType<typeof unitsFor>) =>
  u.weight(0).endsWith('oz') ? { weight: 2.835, thick: 0.254 } : { weight: 1, thick: 0.1 };

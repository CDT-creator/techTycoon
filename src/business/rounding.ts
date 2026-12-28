import { clamp } from '../design/engineering/maths';

/** Rounds to a step the way people do: a half goes away from zero, below it as well. */
function to(step: number, n: number): number {
  const steps = n / step;
  // Counting in hundredths leaves dust, and dust must not decide which way a half goes.
  const size = Math.round(Math.abs(steps) + 1e-7);
  return size === 0 ? 0 : Number((Math.sign(steps) * size * step).toFixed(4));
}
export const whole = (n: number) => to(1, n);
export const tenth = (n: number) => to(0.1, n);
export const hundredth = (n: number) => to(0.01, n);
export const within = (n: number, min: number, max: number) => clamp(n, { min, max });

export const cents = (dollars: number) => whole(dollars * 100);

type Point = readonly [x: number, y: number];
/** Straight lines through points, and on past both ends in the same direction. */
export function onLine(x: number, points: readonly Point[]): number {
  let i = 0;
  while (i < points.length - 2 && x > points[i + 1]![0]) i++;
  const [[x0, y0], [x1, y1]] = [points[i]!, points[i + 1]!];
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
}

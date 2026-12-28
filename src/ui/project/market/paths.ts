import type { Range } from '../../../business';

/** Pictures are drawn in a field of 100 by 100 and stretched over whatever room there is. */
export const FIELD = 100;
type Point = readonly [x: number, y: number];

const at = ([x, y]: Point) => `${x.toFixed(2)} ${y.toFixed(2)}`;

export const lineOf = (points: readonly Point[]) => `M${points.map(at).join('L')}`;
/** Between a line and a level, or between a line and another one. */
export const areaOf = (points: readonly Point[], under: number | readonly Point[]) => {
  const back =
    typeof under === 'number'
      ? ([
          [points.at(-1)![0], under],
          [points[0]![0], under],
        ] as const)
      : under.toReversed();
  return `${lineOf([...points, ...back])}Z`;
};

/** A soft hill over what is possible, highest over what is likely. It stands on `foot`. */
export function hump({ low, middle, high }: Range, foot: number, top: number): string {
  // The slopes begin and end level, so nothing looks as if it were cut off.
  const rise = (from: number, to: number, a: number, b: number) =>
    `C${at([from + (to - from) * 0.45, a])} ${at([from + (to - from) * 0.62, b])} ${at([to, b])}`;
  return `M${at([low, foot])}${rise(low, middle, foot, top)}${rise(middle, high, top, foot)}Z`;
}

/** Outlines of a phone that has been cut through, for the edge pictures and the stack drawing. */
export type Point = readonly [x: number, y: number];

export const path = (points: readonly Point[]) =>
  `M${points.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}Z`;

/** Even steps along a face, close enough together for its curve to look smooth. */
export const steps = (from: number, to: number, count = 24) =>
  Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count);

/**
 * A layer that follows a face: its surface, and the same line `deep` further down.
 * `line` gives points of the surface in order, with y pointing down.
 */
export const layer = (line: readonly Point[], deep: number) =>
  path([...line, ...[...line].reverse().map(([x, y]): Point => [x, y + deep])]);

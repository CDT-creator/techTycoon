export type Curve = readonly (readonly [x: number, y: number])[];

/** The height at x of a line drawn through the points. Level beyond both ends. */
export function along(x: number, ...curve: Curve): number {
  let [x0, y0] = curve[0]!;
  if (x <= x0) return y0;
  for (const [x1, y1] of curve) {
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1);
    [x0, y0] = [x1, y1];
  }
  return y0;
}
export const clamp = (n: number, { min, max }: { min: number; max: number }) =>
  Math.min(max, Math.max(min, n));
export const share = (n: number) => clamp(n, { min: 0, max: 1 });
export const round = (n: number, places = 0) => Math.round(n * 10 ** places) / 10 ** places;
/** Up to the next step of 0.1, ignoring rounding dust. */
export const up = (n: number) => Math.ceil(n * 10 - 1e-6) / 10;
export const total = (list: number[]) => list.reduce((a, b) => a + b, 0);

export function once<T>(make: () => T): () => T {
  let made: { value: T } | undefined;
  return () => (made ??= { value: make() }).value;
}

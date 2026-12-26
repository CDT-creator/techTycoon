/** Small helpers for moving things with weight. All take and give 0 to 1. */
export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** How far `t` has got between two moments. */
export const span = (t: number, from: number, to: number) => clamp01((t - from) / (to - from));

/** Starts and stops gently. */
export const smooth = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
/** Leaves gently, lands softly. The exponent sets how heavy it feels. */
export const heavy = (t: number, power = 3) =>
  t < 0.5 ? 0.5 * (2 * t) ** power : 1 - 0.5 * (2 - 2 * t) ** power;
export const settle = (t: number) => 1 - (1 - t) ** 3;
export const leave = (t: number) => t * t;
/** Goes a little too far and comes back. */
export const spring = (t: number, over = 1.2) =>
  1 + (over + 1) * (t - 1) ** 3 + over * (t - 1) ** 2;
/** Up and back down again. */
export const hop = (t: number) => Math.sin(Math.PI * clamp01(t));

/** A tight lid: air has to get in first, so it creeps, then comes free. */
export const cushion = (t: number) =>
  0.16 * smooth(span(t, 0, 0.6)) + 0.84 * heavy(span(t, 0.38, 1), 2.6);

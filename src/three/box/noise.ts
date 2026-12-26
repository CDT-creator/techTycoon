import { random } from '../grain';

/** A number from a piece of text, to seed `random`. */
export function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Smooth noise from 0 to 1 over a square of 0 to 1 that repeats without a seam. */
export function tileNoise(
  cells: number,
  seed: number,
  /** Fewer or more cells down than across gives streaks. */
  down = cells,
): (u: number, v: number) => number {
  const next = random(seed);
  const grid = Float32Array.from({ length: cells * down }, next);
  const ease = (t: number) => t * t * (3 - 2 * t);
  const at = (x: number, y: number) =>
    grid[(((y % down) + down) % down) * cells + (((x % cells) + cells) % cells)]!;
  return (u, v) => {
    const x = u * cells;
    const y = v * down;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = ease(x - x0);
    const fy = ease(y - y0);
    const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * fx;
    const low = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * fx;
    return top + (low - top) * fy;
  };
}

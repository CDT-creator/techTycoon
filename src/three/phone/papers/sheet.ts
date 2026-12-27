import type { Tone } from './tones';

/** Something to paint on. */
export function canvas(width: number, height: number): CanvasRenderingContext2D {
  const element = document.createElement('canvas');
  element.width = width;
  element.height = height;
  return element.getContext('2d')!;
}

export interface Sheet {
  c: CanvasRenderingContext2D;
  w: number;
  h: number;
  tone: Tone;
  /** Brightness of the colour that was picked. */
  light: number;
}

/**
 * A wallpaper. Words will cover it down to `low`, so a ring or a planet, which they
 * would run across, stands below that.
 */
export type Paint = (s: Sheet & { low: number }) => void;

export function wash({ c, w, h }: Sheet, stops: [number, string][], from = [0, 0], to = [0, 1]) {
  const g = c.createLinearGradient(from[0]! * w, from[1]! * h, to[0]! * w, to[1]! * h);
  stops.forEach(([at, colour]) => g.addColorStop(at, colour));
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
}

export function glow({ c }: Sheet, x: number, y: number, r: number, stops: [number, string][]) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  stops.forEach(([at, colour]) => g.addColorStop(at, colour));
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

/** The same numbers every time, so a wallpaper never changes on its own. */
export function dice(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

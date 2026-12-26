import { useMemo, useSyncExternalStore } from 'react';
import { FONT } from '../../../three/logo';
import { posterLines } from './captions';

export interface PosterType {
  lines: string[];
  /** Pixels. */
  size: number;
  top: number;
  /** Where the scene may start. The phone stands in front of the foot of a short last line. */
  bottom: number;
  /** The name stands beside the phone. */
  wide: boolean;
}

const LEADING = 0.9;
const SIDE = 20;
const watch = (fn: () => void) => {
  addEventListener('resize', fn);
  return () => removeEventListener('resize', fn);
};

/** Width of the widest line, as a share of the height of the letters. */
function reachOf(lines: string[]): number {
  const c = document.createElement('canvas').getContext('2d')!;
  c.font = `700 100px ${FONT}`;
  c.letterSpacing = '-5px';
  return Math.max(1, ...lines.map((line) => c.measureText(line).width)) / 100;
}

/**
 * Sets a name as large as the screen allows, in as many lines as suit its shape. On
 * an upright screen it stands over the phone, on a wide one beside it.
 */
export function usePosterType(name: string): PosterType {
  const room = useSyncExternalStore(watch, () => `${innerWidth} ${innerHeight}`);
  return useMemo(() => {
    const [w, h] = room.split(' ').map(Number) as [number, number];
    const wide = w >= h;
    const lines = posterLines(name);
    const across = wide ? w * 0.52 - SIDE : w - SIDE * 2;
    const size = Math.min(across / reachOf(lines), (h * (wide ? 0.56 : 0.3)) / lines.length);
    const top = Math.max(wide ? 12 : 24, h * 0.035);
    const overlap = lines.length > 1 ? 0.3 : 0;
    return { lines, size, top, wide, bottom: top + size * (LEADING * lines.length - overlap) };
  }, [name, room]);
}

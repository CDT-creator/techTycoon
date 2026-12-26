import type { Figures } from '../../design/engineering';

type Space = Figures['space'];

export interface Block {
  id: string;
  label: string;
  volume: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Parts that get a full slice of the phone to themselves. The rest are stacked together. */
const LARGE = 2;
const STACK = 5;

/**
 * Lays the parts out along a phone lying on its side, so that the area of each
 * is its share of the space there is. When they need more than that, they run
 * past the end by exactly as much as they are over.
 */
export function pack({ total, lines }: Space, length: number, across: number): Block[] {
  // A body too thin to hold anything still gets a drawing.
  const perVolume = length / Math.max(total, 1);
  const sorted = [...lines].sort((a, b) => b.volume - a.volume);
  const slices = sorted.slice(0, LARGE).map((l) => [l]);
  const small = sorted.slice(LARGE);
  for (let i = 0; i < small.length; i += STACK) slices.push(small.slice(i, i + STACK));

  let x = 0;
  return slices.flatMap((slice) => {
    const volume = slice.reduce((sum, l) => sum + l.volume, 0);
    const width = volume * perVolume;
    let y = 0;
    const blocks = slice.map((l) => {
      const height = (l.volume / volume) * across;
      const block = { ...l, x, y, width, height };
      y += height;
      return block;
    });
    x += width;
    return blocks;
  });
}

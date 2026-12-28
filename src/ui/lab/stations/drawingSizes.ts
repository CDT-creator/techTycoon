import { limits } from '../../../design/engineering';
import type { Shelves } from '../../../design/days';
import { bandOf } from '../../../design/market';
import type { PhoneDesign } from '../../../design/types';
import { snapTo } from '../../kit/format';

export interface ReadySize {
  id: string;
  name: string;
  blurb: string;
  width: number;
  height: number;
}

interface Shape {
  id: string;
  name: string;
  blurb(year: number): string;
  /** The class of phone it is measured against. What is large in 2007 is tiny in 2020. */
  beside: 'middle' | 'top';
  /** Times the width and the height of that phone. */
  by: [width: number, height: number];
  /** The first year with a screen to fill it. */
  from?: number;
}

/** What most people buy, what the best of them buy, then the shapes that go their own way. */
const SHAPES: Shape[] = [
  {
    id: 'usual',
    name: 'The usual',
    // Until 2011 most people still carried keys.
    blurb: (year) =>
      `${year < 2011 ? 'The ordinary touch phone of' : 'What most people carry in'} ${year}. Nobody will notice it.`,
    beside: 'middle',
    by: [1, 1],
  },
  {
    id: 'top',
    name: 'Top class',
    blurb: (year) => `As the dearest phones of ${year} are made.`,
    beside: 'top',
    by: [1, 1],
  },
  {
    id: 'pocket',
    name: 'Pocket',
    blurb: () => 'Disappears in a pocket. Small to type on.',
    beside: 'middle',
    by: [0.9, 0.89],
  },
  {
    id: 'compact',
    name: 'Compact',
    blurb: () => 'A thumb gets nearly everywhere. Less room for a battery.',
    beside: 'middle',
    by: [0.95, 0.95],
  },
  {
    id: 'large',
    name: 'Large',
    blurb: () => 'A big screen and a big battery. A stretch for one hand.',
    beside: 'top',
    by: [1.05, 1.05],
  },
  {
    id: 'cinema',
    name: 'Tall',
    blurb: () => 'Films fill it from edge to edge. The top is hard to reach.',
    beside: 'middle',
    by: [0.96, 1.12],
    from: 2017,
  },
  {
    id: 'passport',
    name: 'Wide',
    blurb: () => 'Shaped like a passport. Good for reading, odd in a pocket.',
    beside: 'middle',
    by: [1.14, 0.88],
  },
  {
    id: 'slab',
    name: 'Slab',
    blurb: () => 'Nearly a tablet. Two hands, and a coat with deep pockets.',
    beside: 'top',
    by: [1.15, 1.15],
    from: 2011,
  },
];

const sized = (key: 'width' | 'height', { beside, by }: Shape, shelves: Shelves) => {
  const { min, max, step } = limits[key];
  return snapTo(bandOf(key, shelves)[beside] * by[key === 'width' ? 0 : 1], min, max, step);
};

/** The sizes to choose from. While the best are made like the rest, those two are one size. */
export function readySizes(shelves: Shelves): ReadySize[] {
  const { year } = shelves;
  const sizes = SHAPES.filter((s) => (s.from ?? 0) <= year).map((s) => ({
    id: s.id,
    name: s.name,
    blurb: s.blurb(year),
    width: sized('width', s, shelves),
    height: sized('height', s, shelves),
  }));
  return sizes.filter((s) => sizes.find((other) => sizeIs(s, other)) === s);
}

type Outline = Pick<PhoneDesign['body'], 'width' | 'height'>;
export const sizeIs = (a: Outline, b: Outline) => a.width === b.width && a.height === b.height;

export const sizeIn = (sizes: ReadySize[], body: Outline) =>
  sizes.find((s) => sizeIs(s, body))?.id ?? '';

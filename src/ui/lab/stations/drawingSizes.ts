import { limits } from '../../../design/engineering';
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

/** Shapes that were never in fashion long enough to have a year. */
const SHAPES: ReadySize[] = [
  {
    id: 'pocket',
    name: 'Pocket',
    width: 56,
    height: 112,
    blurb: 'Disappears in a pocket. Small to type on.',
  },
  {
    id: 'compact',
    name: 'Compact',
    width: 66,
    height: 138,
    blurb: 'A thumb gets nearly everywhere. Less room for a battery.',
  },
  {
    id: 'large',
    name: 'Large',
    width: 77,
    height: 162,
    blurb: 'A big screen and a big battery. A stretch for one hand.',
  },
  {
    id: 'cinema',
    name: 'Tall',
    width: 69,
    height: 168,
    blurb: 'Films fill it from edge to edge. The top is hard to reach.',
  },
  {
    id: 'passport',
    name: 'Wide',
    width: 82,
    height: 131,
    blurb: 'Shaped like a passport. Good for reading, odd in a pocket.',
  },
  {
    id: 'slab',
    name: 'Slab',
    width: 85,
    height: 178,
    blurb: 'Nearly a tablet. Two hands, and a coat with deep pockets.',
  },
];

const near = (key: 'width' | 'height', n: number) => {
  const { min, max, step } = limits[key];
  return snapTo(n, min, max, step);
};

/** What most people buy that year, what the best of them buy, then the shapes that go their own way. */
export function readySizes(year: number): ReadySize[] {
  const [across, up] = [bandOf('width', year), bandOf('height', year)];
  const of = (id: string, name: string, blurb: string, klass: 'middle' | 'top'): ReadySize => ({
    id,
    name,
    blurb,
    width: near('width', across[klass]),
    height: near('height', up[klass]),
  });
  return [
    of('usual', 'The usual', `What most people carry in ${year}. Nobody will notice it.`, 'middle'),
    of('top', 'Top class', `As the dearest phones of ${year} are made.`, 'top'),
    ...SHAPES,
  ];
}

export const sizeIn = (sizes: ReadySize[], { width, height }: PhoneDesign['body']) =>
  sizes.find((s) => s.width === width && s.height === height)?.id ?? '';

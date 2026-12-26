import { memo } from 'react';
import { sound } from '../../../../audio';
import type { PhoneDesign } from '../../../../design/types';
import { measure, OptionGrid } from '../../../kit';
import { type PanelProps, patch } from '../../panel';

interface Size {
  id: string;
  name: string;
  /** Shown in the heading, so a size of one's own does not leave a gap. */
  about: string;
  width: number;
  height: number;
}
const sizes: Size[] = [
  {
    id: 'pocket',
    name: 'Pocket',
    width: 56,
    height: 112,
    about: 'Disappears in a pocket. Small to type on.',
  },
  {
    id: 'compact',
    name: 'Compact',
    width: 66,
    height: 138,
    about: 'A thumb reaches everything. Less room for a battery.',
  },
  { id: 'everyday', name: 'Everyday', width: 72, height: 150, about: 'The size most people buy.' },
  {
    id: 'large',
    name: 'Large',
    width: 77,
    height: 162,
    about: 'A big screen and a big battery. A stretch for one hand.',
  },
  {
    id: 'cinema',
    name: 'Tall',
    width: 69,
    height: 168,
    about: 'Films fill it from edge to edge. The top is hard to reach.',
  },
  {
    id: 'passport',
    name: 'Wide',
    width: 82,
    height: 131,
    about: 'Shaped like a passport. Good for reading, odd in a pocket.',
  },
];

export const sizeOf = ({ width, height }: PhoneDesign['body']) =>
  sizes.find((s) => s.width === width && s.height === height);

/** Corner to corner in inches, with the borders this phone has. */
function diagonal({ width, height }: Size, { bezelSide, bezelTop, bezelBottom }: Borders): string {
  const inches = Math.hypot(width - bezelSide * 2, height - bezelTop - bezelBottom) / 25.4;
  return measure(inches, 0.1, 'in');
}
type Borders = Pick<PhoneDesign['display'], 'bezelSide' | 'bezelTop' | 'bezelBottom'>;

/** Outlines at one scale, so the sizes can be compared by eye. */
export const SizePicker = memo(
  function SizePicker({ design, edit, look }: PanelProps) {
    const { body, display, name, frame, back } = design;
    return (
      <OptionGrid
        label="Ready-made sizes"
        options={sizes}
        value={sizeOf(body)?.id ?? ''}
        variant="compact"
        figure={(s) => diagonal(s, display)}
        onChange={(_, { width, height, name: size }) => {
          sound('pick');
          const note = `Made ${name} the ${size.toLowerCase()} size`;
          edit(patch('body', { width, height }), 'body.size', note);
          look('whole');
        }}
        picture={(s) => (
          <Outline size={s} radius={body.radius} fill={back.colour} edge={frame.colour} />
        )}
      />
    );
  },
  ({ design: a }, { design: b }) =>
    a.body === b.body &&
    a.display === b.display &&
    a.frame === b.frame &&
    a.back === b.back &&
    a.name === b.name,
);

function Outline(p: { size: Size; radius: number; fill: string; edge: string }) {
  const { width, height } = p.size;
  return (
    <svg viewBox="-90 -90 180 180" aria-hidden>
      <rect
        x={-width / 2}
        y={86 - height}
        width={width}
        height={height}
        rx={Math.min(p.radius, width / 2)}
        fill={p.fill}
        stroke={p.edge}
        strokeWidth={5}
      />
    </svg>
  );
}

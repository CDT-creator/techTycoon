import { type CSSProperties, useId, useMemo } from 'react';
import type { PhoneDesign } from '../../../design/types';
import { figuresOf } from '../../design/figures';
import { pack } from '../../design/packing';

const EDGE = 3;
/** Names short enough to write on a part. */
const SHORT: Record<string, string> = {
  board: 'Board',
  sound: 'Speakers',
  front: 'Selfie',
  keys: 'Keys',
};
/** Width of a letter at the size used on the picture, in millimetres. */
const LETTER = 4.1;

/** The phone lying open on its side, with every part taking its true share of the room. */
export function PackedPhone({ design }: { design: PhoneDesign }) {
  const { space } = figuresOf(design);
  const { width: across, height: length, radius } = design.body;
  const blocks = useMemo(() => pack(space, length, across), [space, length, across]);
  const end = Math.max(length, ...blocks.map((b) => b.x + b.width));
  const over = space.used > space.total;
  const corner = Math.min(radius, across / 2);
  const clip = useId();
  return (
    <svg
      className="tale-pack"
      viewBox={`${-EDGE} ${-EDGE} ${end + EDGE * 2} ${across + EDGE * 2}`}
      role="img"
      aria-label={`The inside is ${Math.round((space.used / Math.max(space.total, 0.1)) * 100)}% full`}
    >
      <rect
        className="tale-shell"
        x={-EDGE / 2}
        y={-EDGE / 2}
        width={length + EDGE}
        height={across + EDGE}
        rx={corner + EDGE / 2}
      />
      <clipPath id={clip}>
        <rect width={length} height={across} rx={corner} />
        <rect x={length - radius} width={end} height={across} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        {blocks.map((b, i) => (
          <g key={b.id} style={{ '--at': Math.min(i, 7) } as CSSProperties}>
            <rect
              x={b.x + 0.5}
              y={b.y + 0.5}
              width={Math.max(b.width - 1, 0.2)}
              height={Math.max(b.height - 1, 0.2)}
              rx={1.4}
            />
            <Name x={b.x + (b.x ? 4 : 8)} y={b.y + (b.y ? 9 : 14)} block={b} />
          </g>
        ))}
      </g>
      {over && <path className="tale-end" d={`M${length} ${-EDGE}V${across + EDGE}`} />}
    </svg>
  );
}

interface NameProps {
  x: number;
  y: number;
  block: { id: string; label: string; width: number; height: number };
}
/** Written on the part itself where there is room for it. */
function Name({ x, y, block }: NameProps) {
  const text = SHORT[block.id] ?? block.label;
  if (block.height < 12 || block.width < text.length * LETTER + 5) return null;
  return (
    <text x={x} y={y}>
      {text}
    </text>
  );
}

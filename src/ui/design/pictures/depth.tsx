import { memo } from 'react';
import type { Lens } from '../../../design/catalog/types';
import type { Hex } from '../../../design/types';
import { COATS } from './lenses';

interface DepthProps {
  thickness: number;
  bump: number;
  /** Depth taken by the glass and the screen in front of the lenses. */
  front: number;
  lenses: Pick<Lens, 'type' | 'depth' | 'ring'>[];
  back: Hex;
  /** What the bump is made of. */
  plate: Hex;
}

/** The phone cut open from the side, to scale: how deep each lens goes and what sticks out. */
export const DepthPicture = memo(function DepthPicture({
  thickness,
  bump,
  front,
  lenses,
  back,
  plate,
}: DepthProps) {
  const widths = lenses.map((l) => (l.type === 'periscope' ? 21 : 11.5) * l.ring);
  const gap = 3;
  const across = Math.max(58, widths.reduce((a, b) => a + b + gap, 0) + 12);
  const deepest = Math.max(thickness + bump, ...lenses.map((l) => front + l.depth));
  const roof = thickness + bump;
  // Heights count from the front glass, which lies at the bottom.
  const y = (up: number) => deepest - up;
  let at = (across - widths.reduce((a, b) => a + b + gap, -gap)) / 2;
  return (
    <svg className="parts-depth" viewBox={`-1 -1.4 ${across + 2} ${deepest + 2.6}`} aria-hidden>
      {bump > 0 && (
        <path
          className="parts-solid"
          fill={plate}
          d={`M4 ${y(thickness)}L5.2 ${y(roof)}H${across - 5.2}L${across - 4} ${y(thickness)}Z`}
        />
      )}
      <rect
        className="parts-solid"
        fill={back}
        x="0"
        y={y(thickness)}
        width={across}
        height={thickness}
        rx="1.6"
      />
      <rect
        className="parts-hollow"
        x="1.2"
        y={y(thickness - 0.8)}
        width={across - 2.4}
        height={thickness - 0.8 - front}
        rx="0.6"
      />
      <rect
        x="0.6"
        y={y(front)}
        width={across - 1.2}
        height={front - 0.3}
        rx="0.7"
        fill="#17181c"
      />
      {lenses.map((l, i) => {
        const [x, w] = [at, widths[i]!];
        at += w + gap;
        const top = front + l.depth;
        const over = Math.max(0, top - roof);
        return (
          <g key={i}>
            <rect x={x} y={y(top)} width={w} height={l.depth} rx="0.5" fill="#43464f" />
            <rect
              x={x + w * 0.1}
              y={y(top) + 0.5}
              width={w * 0.8}
              height={l.depth * 0.22}
              rx="0.3"
              fill={COATS[l.type][0]}
            />
            <rect
              x={x + w * 0.2}
              y={y(top) + l.depth * 0.42}
              width={w * 0.6}
              height={l.depth * 0.14}
              rx="0.3"
              fill={COATS[l.type][1]}
            />
            <rect
              x={x + w * 0.12}
              y={y(front + 0.9)}
              width={w * 0.76}
              height="0.6"
              fill="#8fd0a8"
            />
            {over > 0.05 && (
              <rect
                className="parts-over"
                x={x - 0.4}
                y={y(top) - 0.4}
                width={w + 0.8}
                height={over + 0.4}
                rx="0.5"
              />
            )}
          </g>
        );
      })}
    </svg>
  );
});

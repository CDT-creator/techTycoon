import { memo } from 'react';
import type { PhoneDesign } from '../../../design/types';
import { type BodyShape, bodyShape } from '../../../three/phone/shape';
import './EdgeSection.css';
import { layer, path, type Point, steps } from './EdgeSectionPaths';

const PANE = 0.75;
const COVER = 0.85;

/** Where a panel starts, in from the edge of the body. */
const startOf = (points: BodyShape['back']) => Math.min(...points.map((p) => p.inset));

interface EdgeSectionProps {
  design: PhoneDesign;
  /** Width over height of the picture. */
  ratio?: number;
}

/**
 * The edge of the phone cut through, from the same profile that shapes the 3D
 * body: glass above, back below, frame round the outside, battery within.
 */
export const EdgeSection = memo(
  function EdgeSection({ design, ratio = 4 / 3 }: EdgeSectionProps) {
    const shape = bodyShape(design);
    const { half, frontZ, backZ } = shape;
    const { frame, back, display } = design;
    const [glassAt, coverAt] = [startOf(shape.glass), startOf(shape.back)];
    const airAt = Math.min(glassAt, coverAt);
    const top = (x: number) => frontZ(x) - PANE - 0.12;
    const tall = Math.max(half * 2 + 3.4, 11.5);
    const wide = tall * ratio;
    const face = (from: number, surface: (inset: number) => number): Point[] =>
      steps(from, wide).map((x) => [x, -surface(x)]);
    const inner = { top: -half + 2, bottom: half - 1.7 };
    return (
      <svg viewBox={`-1.7 ${-tall / 2} ${wide} ${tall}`} aria-hidden>
        <path
          d={path([
            ...face(airAt, (x) => frontZ(x) - 0.2),
            ...face(airAt, (x) => backZ(x) + 0.2).reverse(),
          ])}
          className="cut-air"
        />
        {inner.bottom - inner.top > 1 && (
          <rect
            x={Math.max(glassAt, coverAt) + 3.6}
            y={inner.top}
            width={wide}
            height={inner.bottom - inner.top}
            rx={0.7}
            className="cut-battery"
          />
        )}
        <path d={layer(face(coverAt, backZ), -COVER)} fill={back.colour} className="cut-line" />
        <path
          d={layer(face(display.bezelSide + 0.4, top), 0.42)}
          fill={display.wallpaperColour}
          opacity={0.95}
        />
        <path d={layer(face(glassAt, frontZ), PANE)} fill="#a9c3cc" className="cut-line" />
        <path
          d={path(shape.frame.map((p): Point => [p.inset, -p.z]))}
          fill={frame.colour}
          className="cut-line"
        />
      </svg>
    );
  },
  ({ design: a, ratio: p }, { design: b, ratio: q }) =>
    p === q &&
    a.body === b.body &&
    a.frame === b.frame &&
    a.back === b.back &&
    a.display === b.display,
);

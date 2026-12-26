import { memo } from 'react';
import type { PhoneDesign } from '../../../design/types';
import { type BodyShape, bodyShape } from '../../../three/phone/shape';

/** How far in from the edge the drawing goes, in millimetres. */
const REACH = 15;
const PANE = 0.75;
const COVER = 0.85;

type Point = readonly [x: number, y: number];
const path = (points: Point[]) =>
  `M${points.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}Z`;
const steps = (from: number) =>
  Array.from({ length: 25 }, (_, i) => from + ((REACH + 2 - from) * i) / 24);

/** A sheet that follows a face: its surface, and the same line a little way inside. */
function sheet(from: number, surface: (inset: number) => number, deep: number): string {
  const at = steps(from);
  return path([
    ...at.map((x): Point => [x, -surface(x)]),
    ...at.reverse().map((x): Point => [x, -surface(x) + deep]),
  ]);
}

/** Where a panel starts, in from the edge of the body. */
const startOf = (points: BodyShape['back']) => Math.min(...points.map((p) => p.inset));

interface EdgeSectionProps {
  design: PhoneDesign;
}

/**
 * The edge of the phone cut through, from the same profile that shapes the 3D
 * body: glass above, back below, frame round the outside, battery within.
 */
export const EdgeSection = memo(
  function EdgeSection({ design }: EdgeSectionProps) {
    const shape = bodyShape(design);
    const { half, frontZ, backZ } = shape;
    const { frame, back, display } = design;
    const [glassAt, coverAt] = [startOf(shape.glass), startOf(shape.back)];
    const airAt = Math.min(glassAt, coverAt);
    const top = (x: number) => frontZ(x) - PANE - 0.12;
    const tall = Math.max(half * 2 + 3.4, 11.5);
    const inner = { top: -half + 2, bottom: half - 1.7 };
    return (
      <svg viewBox={`-1.7 ${-tall / 2} ${(tall * 4) / 3} ${tall}`} aria-hidden>
        <path
          d={path([
            ...steps(airAt).map((x): Point => [x, -frontZ(x) + 0.2]),
            ...steps(airAt)
              .reverse()
              .map((x): Point => [x, -backZ(x) - 0.2]),
          ])}
          className="design-cut-air"
        />
        {inner.bottom - inner.top > 1 && (
          <rect
            x={Math.max(glassAt, coverAt) + 3.6}
            y={inner.top}
            width={REACH}
            height={inner.bottom - inner.top}
            rx={0.7}
            className="design-cut-battery"
          />
        )}
        <path d={sheet(coverAt, backZ, -COVER)} fill={back.colour} className="design-cut-line" />
        <path
          d={sheet(display.bezelSide + 0.4, top, 0.42)}
          fill={display.wallpaperColour}
          opacity={0.95}
        />
        <path d={sheet(glassAt, frontZ, PANE)} fill="#a9c3cc" className="design-cut-line" />
        <path
          d={path(shape.frame.map((p): Point => [p.inset, -p.z]))}
          fill={frame.colour}
          className="design-cut-line"
        />
      </svg>
    );
  },
  ({ design: a }, { design: b }) =>
    a.body === b.body && a.frame === b.frame && a.back === b.back && a.display === b.display,
);

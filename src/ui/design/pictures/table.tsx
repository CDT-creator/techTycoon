import { memo } from 'react';
import type { CameraLayout } from '../../../design/layout';
import type { PhoneDesign } from '../../../design/types';

interface TableProps {
  body: Pick<PhoneDesign['body'], 'width' | 'thickness'>;
  bump: number;
  bounds: CameraLayout['bounds'];
  /** The bump is in the middle or runs right across, so nothing leans. */
  level: boolean;
  /** Pressing the free side tips it over. */
  rocks: boolean;
  back: string;
  camera: string;
}

/**
 * The phone lying on its back on a table, seen from its lower end and to scale. A
 * bump on one side lifts that side, and a tap on the other side tips it over.
 */
export const TablePicture = memo(function TablePicture({
  body: { width, thickness },
  bump,
  bounds,
  level,
  rocks,
  back,
  camera,
}: TableProps) {
  // Seen from this end, a camera on the left of the back is on the right.
  const [from, to] = [-bounds.x - bounds.width / 2, -bounds.x + bounds.width / 2];
  const near = bounds.x < 0 ? 1 : -1;
  /** It stands on the inner edge of the bump and on the far edge of the body. */
  const reach = width / 2 + (near > 0 ? from : -to);
  const degrees = level ? 0 : (-near * Math.atan(bump / reach) * 180) / Math.PI;
  const lift = level ? bump : 0;
  const pivot = level ? 0 : (-near * width) / 2;
  const span = width + 16;
  return (
    <svg
      className="optics-table"
      viewBox={`${-span / 2} ${-thickness - 7} ${span} ${thickness + 10}`}
      data-rocks={rocks || undefined}
      aria-hidden
    >
      <path d={`M${-span / 2} 0H${span / 2}V3H${-span / 2}Z`} className="optics-table-top" />
      <g transform={`translate(${pivot} 0)`}>
        <g transform={`rotate(${degrees})`}>
          <g transform={`translate(${-pivot} ${-lift})`}>
            {bump > 0 && (
              <rect
                x={from}
                y={-0.4}
                width={to - from}
                height={bump + 0.4}
                rx={Math.min(0.9, bump / 2)}
                fill={camera}
                className="optics-table-line"
              />
            )}
            <rect
              x={-width / 2}
              y={-thickness}
              width={width}
              height={thickness}
              rx={Math.min(3, thickness * 0.4)}
              fill={back}
              className="optics-table-line"
            />
            <rect
              x={-width / 2 + 1.5}
              y={-thickness}
              width={width - 3}
              height="0.9"
              fill="#111216"
            />
          </g>
        </g>
      </g>
      {rocks && (
        <path
          d={`M${-near * (width / 2 - 7)} ${-thickness - 5.2}v3.4m-1.3-1.4 1.3 1.6 1.3-1.6`}
          className="optics-table-push"
        />
      )}
    </svg>
  );
});

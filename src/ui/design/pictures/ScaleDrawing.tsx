import { memo } from 'react';
import { bodyPath, boxPath, screenBox } from '../../../design/layout';
import type { PhoneDesign } from '../../../design/types';
import { useUnits } from '../units';

/** A bank card is the same size everywhere, and everyone has held one. */
const CARD = { width: 85.6, height: 54, radius: 3.2 };
const TALL = 168;

/** The phone from the front and from the side, drawn to scale next to a bank card. */
export const ScaleDrawing = memo(
  function ScaleDrawing({ design }: { design: PhoneDesign }) {
    const { length, thick } = useUnits();
    const { width, height, thickness, radius } = design.body;
    const { bump } = design.camera;
    const tall = Math.max(TALL, height + 14);
    // Everything stands on the same line.
    const floor = tall / 2 - 13;
    const middle = floor - height / 2;
    const side = 36 + 90 + 14;
    const card = side + 20 + 22;
    return (
      <svg
        className="design-scale"
        viewBox={`0 ${-tall / 2} ${card + CARD.width + 4} ${tall}`}
        role="img"
        aria-label={`${length(width)} wide, ${length(height)} tall and ${thick(thickness)} thick, next to a bank card`}
      >
        <path d={`M20 ${floor}H${card + CARD.width + 4}`} className="design-scale-floor" />
        <g transform={`translate(${36 + 45} ${middle})`}>
          <path d={bodyPath(design)} fill={design.frame.colour} className="design-scale-edge" />
          <path d={boxPath(screenBox(design))} fill="#0c0c0e" />
        </g>
        <g transform={`translate(${side} ${middle})`}>
          <path
            d={boxPath({
              x: thickness / 2,
              y: 0,
              width: thickness,
              height,
              radius: Math.min(radius, thickness * 0.3),
            })}
            fill={design.frame.colour}
            className="design-scale-edge"
          />
          {bump > 0 && (
            <rect
              x={thickness}
              y={-height / 2 + 6}
              width={bump}
              height={height * 0.2}
              fill={design.camera.colour}
              className="design-scale-edge"
            />
          )}
        </g>
        <g transform={`translate(${card} ${floor - CARD.height})`}>
          <rect
            width={CARD.width}
            height={CARD.height}
            rx={CARD.radius}
            className="design-scale-card"
          />
          <rect y="8" width={CARD.width} height="10" className="design-scale-stripe" />
          <rect x="8" y="26" width="12" height="9" rx="2" className="design-scale-stripe" />
        </g>
        <g className="design-scale-size figure">
          <path d={`M24 ${floor}V${floor - height}M20 ${floor}h8M20 ${floor - height}h8`} />
          <text transform={`translate(17 ${middle}) rotate(-90)`}>{length(height)}</text>
          <text x="81" y={floor + 11}>
            {length(width)}
          </text>
          <text x={side + thickness / 2} y={floor + 11}>
            {thick(thickness)}
          </text>
          <text x={card + CARD.width / 2} y={floor + 11}>
            Bank card
          </text>
        </g>
      </svg>
    );
  },
  ({ design: a }, { design: b }) =>
    a.body === b.body &&
    a.frame.colour === b.frame.colour &&
    a.display === b.display &&
    a.camera === b.camera,
);

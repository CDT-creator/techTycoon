import { bodyPath, boxPath, cutoutPath, frontLayout, screenBox } from '../../design/layout';
import type { PhoneDesign } from '../../design/types';
import { edgePath } from './outlines';
import { mm, type Units } from './spec';

/** Pixels to a millimetre. Lettering is drawn at the same size whatever the phone. */
const SCALE = 1.32;
const TEXT = 13 / SCALE;
/** Room for a dimension line and its figure. */
const MARGIN = { left: 24, top: 15, gap: 17, right: 9 };

/** Front and edge to the same scale with their measurements, as on a maker's drawing. */
export function SizeDrawing({ design, units }: { design: PhoneDesign; units: Units }) {
  const { width, height, thickness } = design.body;
  const { bump } = design.camera;
  const { selfie, earpiece, keys } = frontLayout(design);
  const total = {
    width: MARGIN.left + width + MARGIN.gap + bump + thickness + MARGIN.right,
    height: MARGIN.top + height + 1,
  };
  const side = MARGIN.left + width + MARGIN.gap + bump;
  return (
    <svg
      className="device-drawing"
      viewBox={`0 0 ${total.width} ${total.height}`}
      width={total.width * SCALE}
      height={total.height * SCALE}
      role="img"
      aria-label={`${mm(height, units)} tall, ${mm(width, units)} wide and ${mm(thickness, units)} thick`}
      style={{ fontSize: TEXT }}
    >
      <Span x1={MARGIN.left} x2={MARGIN.left + width} y={MARGIN.top - 5} label={mm(width, units)} />
      <g transform={`translate(${MARGIN.left - 6} ${MARGIN.top + height}) rotate(-90)`}>
        <Span x1={0} x2={height} y={0} label={mm(height, units)} />
      </g>
      <g transform={`translate(${MARGIN.left + width / 2} ${MARGIN.top + height / 2})`}>
        <path className="device-drawing-body" d={bodyPath(design)} />
        <path className="device-drawing-fill" d={boxPath(screenBox(design))} />
        <path className="device-drawing-body" d={cutoutPath(design)} />
        {earpiece && <path d={boxPath(earpiece)} />}
        {selfie && <circle cx={selfie.x} cy={-selfie.y} r={selfie.r} />}
        {keys.map((k) => (
          <path key={k.kind} d={boxPath(k)} />
        ))}
      </g>
      <path
        className="device-drawing-body"
        transform={`translate(${side} ${MARGIN.top})`}
        d={edgePath(design)}
      />
      <text x={side + thickness / 2} y={MARGIN.top - 5 - TEXT * 0.35} textAnchor="middle">
        {mm(thickness, units)}
      </text>
    </svg>
  );
}

/** A dimension line with a tick at each end and its figure in the middle. */
function Span({ x1, x2, y, label }: { x1: number; x2: number; y: number; label: string }) {
  return (
    <>
      <path
        className="device-drawing-line"
        d={`M${x1} ${y}H${x2}M${x1} ${y - 2}v4M${x2} ${y - 2}v4`}
      />
      <text x={(x1 + x2) / 2} y={y - TEXT * 0.35} textAnchor="middle">
        {label}
      </text>
    </>
  );
}

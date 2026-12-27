import { type PointerEvent, useId, useRef } from 'react';
import { bodyBox, boxPath, cutoutPath, screenBox } from '../../../design/layout';
import type { PhoneDesign } from '../../../design/types';
import { factsOf, figuresOf } from '../../design/figures';
import { useUnits } from '../../design/units';
import { measure } from '../../kit';
import './body.css';
import { Hand } from './bodyHand';
import { type Pulling, useGhost, usePull } from './bodyPull';

/** A bank card is the same size everywhere, and everyone has held one. */
const CARD = { width: 85.6, height: 54 };
/** Millimetres kept free: left of the phone, right of it, above for the measurement and below for the palm. */
const ROOM = { left: 118, right: 168, top: 24, bottom: 14 };
/** The sheet only zooms out for phones taller than this, so growing one is seen as growing. */
const USUAL = 128;

interface SizeSheetProps extends Pulling {
  /** With the size it has under the finger. */
  design: PhoneDesign;
}

/** The outline at the drawing board, in a hand and beside a bank card. Its edges can be pulled. */
export function SizeSheet({ design, ...pulling }: SizeSheetProps) {
  const { length } = useUnits();
  const { width, height } = design.body;
  const sheet = useRef<SVGSVGElement>(null);
  const old = useGhost({ width, height });
  const tall = Math.max(USUAL, height) + ROOM.top + ROOM.bottom;
  const wide = ROOM.left + ROOM.right;
  const grid = useId();
  const { pulled, grip } = usePull(sheet, { width: wide, height: tall }, design.body, pulling);
  const top = -height;
  // What the engineers say about its width or height, if they have anything to say.
  const inHand = figuresOf(design).scores.comfort.reasons.find((r) =>
    /\b(wide|tall),/.test(r.text),
  )?.text;
  return (
    <figure className="sheet">
      <svg
        ref={sheet}
        viewBox={`${-ROOM.left} ${ROOM.bottom - tall} ${wide} ${tall}`}
        role="img"
        aria-label={`${length(width)} wide and ${length(height)} tall, in a hand and beside a bank card`}
      >
        <pattern id={grid} width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M0 0H10M0 0V10" className="sheet-grid" />
        </pattern>
        <rect x="-600" y="-400" width="1200" height="800" fill={`url(#${grid})`} />
        <Hand width={width} height={height}>
          <Outline design={design} />
        </Hand>
        {old && (
          <rect
            x={-old.width}
            y={-old.height}
            width={old.width}
            height={old.height}
            rx={design.body.radius}
            className="sheet-ghost"
          />
        )}
        <g
          className="sheet-size figure"
          data-on={pulled === 'width' || pulled === 'both' || undefined}
        >
          <path d={`M${-width} ${top - 6}H0M${-width} ${top - 9}v6M0 ${top - 9}v6`} />
          <text x={-width / 2} y={top - 9}>
            {length(width)}
          </text>
        </g>
        <g
          className="sheet-size figure"
          data-on={pulled === 'height' || pulled === 'both' || undefined}
        >
          <path d={`M${-width - 17} ${top}V0M${-width - 20} ${top}h6M${-width - 20} 0h6`} />
          <text transform={`translate(${-width - 20} ${top / 2}) rotate(-90)`}>
            {length(height)}
          </text>
        </g>
        <Side design={design} />
        <Card />
        <Knob at={[-width, top * 0.74]} on={pulled === 'width'} {...grip('width')} />
        <Knob at={[-width / 2, top]} on={pulled === 'height'} {...grip('height')} />
        <Knob at={[-width, top]} on={pulled === 'both'} large {...grip('both')} />
      </svg>
      <p>
        <b className="figure">{measure(factsOf(design).screen.diagonal, 0.1)}</b>
        <span>inch screen</span>
      </p>
      <figcaption>{inHand}</figcaption>
    </figure>
  );
}

/** The front as a draughtsman would draw it, with a tint of the wallpaper. */
function Outline({ design }: { design: PhoneDesign }) {
  const { width, height } = design.body;
  return (
    <g transform={`translate(${-width / 2} ${-height / 2})`}>
      <path d={boxPath(bodyBox(design))} className="sheet-body" />
      <path
        d={boxPath(screenBox(design))}
        className="sheet-screen"
        fill={design.display.wallpaperColour}
      />
      <path d={cutoutPath(design)} className="sheet-hole" />
    </g>
  );
}

/** The same phone from the side, for how deep it is. */
function Side({ design }: { design: PhoneDesign }) {
  const { thick } = useUnits();
  const { height, thickness } = design.body;
  const { bump } = design.camera;
  return (
    <g transform={`translate(42 ${-height})`} className="sheet-side">
      {bump > 0 && (
        <rect x={thickness - 1} y={height * 0.05} width={bump + 1} height={height * 0.2} />
      )}
      <rect width={thickness} height={height} rx={thickness * 0.36} />
      <text x={thickness / 2} y="-9" className="figure">
        {thick(thickness)}
      </text>
    </g>
  );
}

function Card() {
  const { width, height } = CARD;
  return (
    <g transform={`translate(${ROOM.right - width - 9} ${-height})`} className="sheet-card">
      <rect width={width} height={height} rx="3.2" />
      <path d={`M0 9H${width}v11H0Z`} />
      <rect x="8" y="29" width="12" height="9" rx="2" />
      <text x={width - 8} y={height - 8}>
        Bank card
      </text>
    </g>
  );
}

interface KnobProps {
  at: [x: number, y: number];
  on: boolean;
  large?: boolean;
  onPointerDown(e: PointerEvent<SVGGElement>): void;
}
/** A round grip on an edge, with room for a fingertip round it. The dials do the same with keys. */
function Knob({ at: [x, y], on, large, ...drag }: KnobProps) {
  return (
    <g
      transform={`translate(${x} ${y})`}
      className="sheet-knob"
      data-on={on || undefined}
      data-own-drag
      {...drag}
    >
      <circle r={large ? 6.4 : 4.8} />
      {/* A browser only leaves a finger to a drag on a box like this one, not on a drawn shape. */}
      <foreignObject x="-19" y="-19" width="38" height="38">
        <div className="sheet-touch" />
      </foreignObject>
    </g>
  );
}

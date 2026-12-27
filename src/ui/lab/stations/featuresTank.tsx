import type { CSSProperties } from 'react';
import type { PhoneDesign } from '../../../design/types';

type Water = PhoneDesign['inside']['water'];

/** Where the phone hangs: its lower end in the picture, how far it leans, and how the card reads. */
const PLACES: Record<Water, { x: number; low: number; lean: number; says: string }> = {
  none: { x: 38, low: 30, lean: 0, says: 'Stays on the side' },
  splash: { x: 150, low: 33, lean: -9, says: 'Rain, not a bath' },
  ip67: { x: 176, low: 74, lean: 11, says: '1 m for half an hour' },
  ip68: { x: 196, low: 97, lean: 83, says: 'The bottom of a pool' },
};
/** Millimetres of water in the picture for each metre. */
const METRE = 38;
const SURFACE = 37;
const FLOOR = 100;
const TALL = 34;

const DROPS = [
  [104, 6, 0],
  [121, 15, 0.35],
  [133, 3, 0.7],
  [167, 9, 0.15],
  [181, 20, 0.55],
  [195, 4, 0.85],
  [112, 27, 0.6],
  [188, 32, 0.25],
] as const;
const BUBBLES = [
  [-13, 3, 0],
  [12, 2.2, 0.9],
  [-6, 1.6, 1.7],
  [17, 1.4, 2.4],
] as const;

/** The dunk tank: this phone, as deep as its seals allow. */
export function Tank({ design }: { design: PhoneDesign }) {
  const { body, back, frame, display, front, inside } = design;
  const { x, low, lean, says } = PLACES[inside.water];
  const wide = (TALL * body.width) / body.height;
  const round = (body.radius / body.height) * TALL;
  const deep = low > SURFACE + 10;
  const style = { '--x': `${x}px`, '--y': `${low}px`, '--lean': `${lean}deg` } as CSSProperties;
  return (
    <figure className="tank">
      <svg viewBox="0 -9 328 114" aria-hidden>
        <defs>
          <linearGradient id="tank-water" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#58b4bd" stopOpacity="0.82" />
            <stop offset="1" stopColor="#123f4e" stopOpacity="0.95" />
          </linearGradient>
        </defs>
        <rect x="74" y={SURFACE} width="240" height={FLOOR - SURFACE} fill="url(#tank-water)" />
        <path
          d="M150 100 182 37H216L208 100ZM252 100 261 37H275L284 100Z"
          fill="#d6fbf4"
          opacity="0.1"
        />
        {/* The side it stands on when it may not get wet. */}
        <path d="M0 30H66V35H0Z" fill="var(--panel-3)" />
        <path d="M0 35H66V37H0Z" fill="#000" opacity="0.3" />
        <g className="tank-phone" style={style}>
          <g transform={`translate(${-wide / 2} ${-TALL})`}>
            <rect width={wide} height={TALL} rx={round} fill={back.colour} />
            <rect
              width={wide}
              height={TALL}
              rx={round}
              fill={front.colour}
              stroke={frame.colour}
              strokeWidth="1.6"
            />
            <rect
              x={2.2}
              y={(display.bezelTop / body.height) * TALL + 1.2}
              width={wide - 4.4}
              height={TALL * (1 - (display.bezelTop + display.bezelBottom) / body.height) - 2.4}
              rx="1.4"
              fill={display.wallpaperColour}
            />
          </g>
        </g>
        {deep && (
          <g key={inside.water} fill="none" stroke="#e6fffb" strokeWidth="0.9">
            {BUBBLES.map(([dx, r, wait]) => (
              <circle
                key={dx}
                className="tank-bubble"
                cx={x + dx}
                cy={low - TALL * 0.4}
                r={r}
                style={{ animationDelay: `${wait}s` }}
              />
            ))}
          </g>
        )}
        {inside.water === 'splash' && (
          <g stroke="#a8e3e6" strokeWidth="1.5" strokeLinecap="round">
            {DROPS.map(([dx, y, wait]) => (
              <path
                key={dx}
                className="tank-drop"
                d={`M${dx} ${y}v5`}
                style={{ animationDelay: `${wait}s` }}
              />
            ))}
          </g>
        )}
        <rect
          x="74"
          y={SURFACE}
          width="240"
          height={FLOOR - SURFACE}
          fill="url(#tank-water)"
          opacity="0.28"
        />
        <path
          className="tank-top"
          d={`M74 ${SURFACE}H314`}
          stroke="#d9fffa"
          strokeWidth="1.6"
          opacity="0.75"
        />
        {/* The glass, with its scale of depth. */}
        <path
          d={`M74 14V${FLOOR}H314V14`}
          fill="none"
          stroke="#fff"
          strokeOpacity="0.4"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <g stroke="#fff" strokeWidth="1.2" opacity="0.85">
          {[0.5, 1, 1.5].map((m) => (
            <path key={m} d={`M${m === 0.5 ? 306 : 301} ${SURFACE + m * METRE}H313`} />
          ))}
        </g>
        <g className="figure" fill="#fff" fontSize="11.5" textAnchor="end">
          <text x="297" y={SURFACE + METRE + 4}>
            1 m
          </text>
        </g>
      </svg>
      <figcaption>{says}</figcaption>
    </figure>
  );
}

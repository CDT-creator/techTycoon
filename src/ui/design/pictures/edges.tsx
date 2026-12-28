import { memo, useId } from 'react';
import { edgeLayout, type EdgePart, type Side } from '../../../design/layout';
import type { Hex, PhoneDesign } from '../../../design/types';
import { type BodyShape, bodyShape } from '../../../three/phone/shape';
import { Finger } from './finger';
import { type Parts, whole } from './whole';

/** The outline of the phone seen from one of its edges, as three layers. */
function slabs(s: BodyShape, half: number) {
  const layer = (points: { inset: number; z: number }[]) => {
    const right = points.map((p) => `${(half - p.inset).toFixed(2)} ${(-p.z).toFixed(2)}`);
    const left = points.map((p) => `${(p.inset - half).toFixed(2)} ${(-p.z).toFixed(2)}`).reverse();
    return `M${[...right, ...left].join('L')}Z`;
  };
  return { back: layer(s.back), glass: layer(s.glass), frame: layer(s.frame.slice(1, -1)) };
}

interface EdgeProps extends Parts<'body' | 'display' | 'details' | 'inside'> {
  frame: Hex;
  back: Hex;
  side: Side;
  /** A part to put in the middle, or a place in mm. */
  at?: EdgePart['kind'] | number;
  /** Millimetres of edge to show. */
  span: number;
  aspect?: number;
  /** Stand it upright, for the sides. */
  tall?: boolean;
  finger?: boolean;
  /** Kinds of part to ring, with a space between them. */
  point?: string;
  /** Show the edge as it would be with these instead. */
  port?: PhoneDesign['details']['port'];
  grille?: PhoneDesign['details']['grille'];
  sideKey?: PhoneDesign['details']['sideKey'];
  headphone?: boolean;
  simTray?: boolean;
  stylus?: boolean;
  cardSlot?: boolean;
  antennaLines?: boolean;
}

/** An edge of this phone, straight on. */
export const EdgePicture = memo(function EdgePicture({
  body,
  display,
  inside,
  frame,
  back,
  side,
  at = 0,
  span,
  aspect = 4 / 3,
  tall,
  finger,
  point = '',
  ...p
}: EdgeProps) {
  const id = useId();
  const details = {
    ...p.details,
    port: p.port ?? p.details.port,
    grille: p.grille ?? p.details.grille,
    sideKey: p.sideKey ?? p.details.sideKey,
    headphone: p.headphone ?? p.details.headphone,
    simTray: p.simTray ?? p.details.simTray,
    stylus: p.stylus ?? p.details.stylus,
    cardSlot: p.cardSlot ?? p.details.cardSlot,
    antennaLines: p.antennaLines ?? p.details.antennaLines,
  };
  const design = whole({ body, display, details, inside });
  const s = bodyShape(design);
  const parts = edgeLayout(design).parts.filter((e) => e.side === side);
  const upright = side === 'left' || side === 'right';
  const half = (upright ? body.height : body.width) / 2;
  const { back: rear, glass, frame: band } = slabs(s, half);
  const middle = typeof at === 'number' ? at : (parts.find((e) => e.kind === at)?.at ?? 0);
  const [w, h] = tall ? [span * aspect, span] : [span, span / aspect];
  const turn = side === 'left' ? 'rotate(-90) scale(1 -1)' : 'rotate(-90)';
  const edge = { x1: -half, x2: half, y1: 0, y2: 0, gradientUnits: 'userSpaceOnUse' } as const;
  const soft = Math.min(0.49, body.radius / (half * 2));
  return (
    <svg
      viewBox={
        tall ? `${-w / 2} ${-middle - h / 2} ${w} ${h}` : `${middle - w / 2} ${-h / 2} ${w} ${h}`
      }
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
    >
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.34" />
          <stop offset="0.4" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.26" />
        </linearGradient>
        <linearGradient id={`${id}e`} {...edge}>
          <stop offset="0" stopColor="#000" stopOpacity="0.34" />
          <stop offset={soft} stopColor="#000" stopOpacity="0" />
          <stop offset={1 - soft} stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.34" />
        </linearGradient>
      </defs>
      <g transform={tall ? turn : undefined}>
        <path d={rear} fill={back} stroke="#00000030" strokeWidth="0.15" />
        <path d={glass} fill="#1b1c22" stroke="#ffffff30" strokeWidth="0.15" />
        <path d={band} fill={frame} stroke="#00000028" strokeWidth="0.15" />
        <path d={band} fill={`url(#${id})`} />
        <path d={band} fill={`url(#${id}e)`} />
        <g transform={`translate(0 ${-(s.wall.from + s.wall.to) / 2})`}>
          {parts.map((e) => (
            <EdgeItem key={e.kind + e.at} e={e} details={details} half={s.half} finger={finger} />
          ))}
          {parts
            .filter((e) => point.split(' ').includes(e.kind))
            .map((e) => (
              <g key={e.kind} fill="none">
                {[
                  ['#17181a', 0.9],
                  ['#ffffff', 0.45],
                ].map(([stroke, width]) => (
                  <rect
                    key={stroke}
                    x={e.at - e.length / 2 - 1}
                    y={-e.width / 2 - 1}
                    width={e.length + 2}
                    height={e.width + 2}
                    rx={e.width / 2 + 1}
                    stroke={stroke as string}
                    strokeWidth={width}
                  />
                ))}
              </g>
            ))}
        </g>
      </g>
    </svg>
  );
});

const HOLE = { fill: '#0c0c0f', stroke: '#ffffff', strokeOpacity: 0.5, strokeWidth: 0.16 } as const;

function EdgeItem({
  e,
  details,
  half,
  finger,
}: {
  e: EdgePart;
  details: PhoneDesign['details'];
  half: number;
  finger?: boolean;
}) {
  const { at, length: l, width: w, kind } = e;
  const pill = (x: number, long: number, wide: number, props: object = HOLE) => (
    <rect x={x - long / 2} y={-wide / 2} width={long} height={wide} rx={wide / 2} {...props} />
  );
  switch (kind) {
    case 'port':
      return <PortHole at={at} l={l} w={w} port={details.port} />;
    case 'headphone':
      return (
        <g transform={`translate(${at} 0)`}>
          <circle r={w * 0.36} {...HOLE} />
          <circle r={w * 0.26} fill="none" stroke="#c9a55a" strokeWidth="0.22" />
        </g>
      );
    case 'grille': {
      if (details.grille === 'dots') {
        const count = Math.max(2, Math.round(l / 2.2));
        return (
          <g>
            {Array.from({ length: count }, (_, i) => (
              <circle key={i} cx={at + (i - (count - 1) / 2) * (l / count)} r={w / 2} {...HOLE} />
            ))}
          </g>
        );
      }
      if (details.grille === 'slots') {
        const long = (l - 1.6) / 2;
        return (
          <g>
            {pill(at - (long + 1.6) / 2, long, w)}
            {pill(at + (long + 1.6) / 2, long, w)}
          </g>
        );
      }
      const mesh = details.grille === 'mesh';
      return (
        <g>
          {pill(at, l, w, { ...HOLE, fill: mesh ? '#6b6c73' : '#1c1c21' })}
          <path
            d={`M${at - l / 2 + w / 2} ${-w * 0.2}H${at + l / 2 - w / 2}M${at - l / 2 + w / 2} ${w * 0.2}H${at + l / 2 - w / 2}`}
            stroke={mesh ? '#0c0c0f' : '#50515a'}
            strokeWidth="0.42"
            strokeLinecap="round"
            strokeDasharray="0.01 0.8"
          />
        </g>
      );
    }
    case 'microphone':
      return <circle cx={at} r="0.5" fill="#0c0c0f" />;
    case 'infrared':
      return <circle cx={at} r={w / 2} fill="#3a0f1c" stroke="#ffffff50" strokeWidth="0.16" />;
    case 'antenna':
      return <rect x={at - 0.5} y={-half} width="1" height={half * 2} fill="#000" opacity="0.28" />;
    case 'tray':
      return (
        <g>
          {pill(at, l, w, {
            fill: '#ffffff18',
            stroke: '#000',
            strokeOpacity: 0.55,
            strokeWidth: 0.24,
          })}
          <circle cx={at - l / 2 + 1.8} r="0.5" fill="#0c0c0f" />
        </g>
      );
    case 'card':
      return (
        <g>
          <rect
            x={at - l / 2}
            y={-w / 2}
            width={l}
            height={w}
            rx={w * 0.35}
            fill="#ffffff18"
            stroke="#000"
            strokeOpacity="0.6"
            strokeWidth="0.24"
          />
          {pill(at + l / 2 - 1.6, 1.4, w * 0.45)}
        </g>
      );
    case 'stylus':
      return (
        <g>
          {pill(at, l, w, {
            fill: details.keyColour,
            stroke: '#000',
            strokeOpacity: 0.6,
            strokeWidth: 0.26,
          })}
          {pill(at, l * 0.62, w * 0.5, { fill: '#ffffff30' })}
        </g>
      );
    default:
      return (
        <g>
          <rect
            x={at - l / 2}
            y={-w / 2 + 0.25}
            width={l}
            height={w}
            rx={w / 2}
            fill="#000"
            opacity="0.35"
          />
          {pill(at, l, w, {
            fill: details.keyColour,
            stroke: '#000',
            strokeOpacity: 0.4,
            strokeWidth: 0.16,
          })}
          <rect
            x={at - l / 2 + 0.6}
            y={-w / 2 + 0.3}
            width={l - 1.2}
            height={w * 0.3}
            rx={w * 0.15}
            fill="#fff"
            opacity="0.28"
          />
          {kind === 'mute' && (
            <rect
              x={at - l * 0.36}
              y={-w * 0.3}
              width={l * 0.4}
              height={w * 0.6}
              rx={w * 0.3}
              fill="#e8743b"
            />
          )}
          {kind === 'power' && finger && <Finger x={at} y={0} size={w / 10} colour="#fff" />}
        </g>
      );
  }
}

function PortHole({
  at,
  l,
  w,
  port,
}: {
  at: number;
  l: number;
  w: number;
  port: PhoneDesign['details']['port'];
}) {
  if (port === 'barrel')
    return (
      <g transform={`translate(${at} 0)`}>
        <circle r={w / 2} {...HOLE} />
        <circle r={w * 0.15} fill="#c9ccd2" />
      </g>
    );
  if (port === 'magnetic')
    return (
      <g transform={`translate(${at} 0)`}>
        <rect x={-l / 2} y={-w / 2} width={l} height={w} rx={w / 2} {...HOLE} fill="#3a3b41" />
        {[-2, -1, 0, 1, 2].map((i) => (
          <circle key={i} cx={i * l * 0.17} r={Math.min(0.62, w * 0.24)} fill="#d6ae5e" />
        ))}
      </g>
    );
  const reversible = port === 'reversible';
  // Wedge-shaped plugs only go in one way up.
  const taper = port === 'micro' ? 1.1 : 0.9;
  const path = reversible
    ? `M${-l / 2 + w / 2} ${-w / 2}H${l / 2 - w / 2}A${w / 2} ${w / 2} 0 0 1 ${l / 2 - w / 2} ${w / 2}H${-l / 2 + w / 2}A${w / 2} ${w / 2} 0 0 1 ${-l / 2 + w / 2} ${-w / 2}Z`
    : `M${-l / 2} ${-w / 2}H${l / 2}V${w * 0.08}L${l / 2 - taper} ${w / 2}H${-l / 2 + taper}L${-l / 2} ${w * 0.08}Z`;
  const long = l * (reversible ? 0.68 : 0.6);
  const pins = reversible ? 12 : 5;
  return (
    <g transform={`translate(${at} 0)`}>
      <path d={path} {...HOLE} strokeLinejoin="round" />
      <rect x={-long / 2} y={-w * 0.13} width={long} height={w * 0.26} rx="0.15" fill="#2a2b31" />
      {Array.from({ length: pins }, (_, i) => (
        <rect
          key={i}
          x={((i + 0.5) / pins - 0.5) * long * 0.94 - 0.14}
          y={-w * 0.09}
          width="0.28"
          height={w * 0.18}
          fill="#d6ae5e"
        />
      ))}
    </g>
  );
}

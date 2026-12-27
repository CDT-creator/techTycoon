import type { Facts } from '../../../design/engineering';
import type { PhoneDesign } from '../../../design/types';
import { measure } from '../../kit';

/** Parts seen from the side, each filling the box it is given. Used by the stack drawing. */
interface ArtProps {
  width: number;
  height: number;
  design: PhoneDesign;
  facts: Facts;
  /** Units of the drawing for each millimetre. */
  scale: number;
}

const METALS = {
  steel: ['#f1f3f5', '#b9bdc4', '#83888f'],
  dark: ['#5a5d65', '#2b2d32', '#17181b'],
  copper: ['#f0b48c', '#c8794a', '#8f4d28'],
  gold: ['#ffe2a0', '#d8a23c', '#96691c'],
  board: ['#4fae88', '#2f7d5d', '#1c5540'],
  glass: ['#eef8fb', '#b4d3dd', '#8fb6c4'],
};
/** Light from above, for everything that is drawn as solid. */
export const Metals = () => (
  <defs>
    {Object.entries(METALS).map(([name, stops]) => (
      <linearGradient key={name} id={`stack-${name}`} x2="0" y2="1">
        {stops.map((c, i) => (
          <stop key={c} offset={[0, 0.35, 1][i]} stopColor={c} />
        ))}
      </linearGradient>
    ))}
  </defs>
);
const of = (name: keyof typeof METALS) => `url(#stack-${name})`;

export function BatteryArt({ width: w, height: h, design }: ArtProps) {
  return (
    <>
      <rect
        x={w - 12}
        y={h * 0.3}
        width="12"
        height={Math.min(h * 0.4, 14)}
        rx="1"
        fill={of('gold')}
      />
      <rect width={w - 7} height={h} rx="3.5" fill={of('dark')} />
      <path d={`M4 1.2H${w - 11}`} stroke="#8b8f98" strokeLinecap="round" />
      {h > 16 && (
        <text x={(w - 7) / 2} y={h / 2 + 4.5} className="stack-label figure">
          {measure(design.inside.battery, 1, w > 78 ? 'mAh' : '')}
        </text>
      )}
    </>
  );
}

/** Cooling against the screen, then chips under their cans on both sides of the board. */
export function BoardArt({ width: w, height: h, facts, scale }: ArtProps) {
  const cool = Math.min(h * 0.4, facts.cooling.thickness * scale);
  const room = h - cool;
  const [high, board] = [room * 0.4, Math.max(2.2, room * 0.16)];
  const at = (share: number) => cool + room * share;
  return (
    <>
      {cool > 0.5 && <rect width={w} height={Math.max(1.6, cool)} fill={of('copper')} />}
      <rect x="4" y={at(0.02)} width={w * 0.5} height={high} rx="1" fill={of('steel')} />
      <rect
        x={w * 0.66}
        y={at(0.17)}
        width={w * 0.24}
        height={high - room * 0.15}
        fill={of('dark')}
      />
      <rect y={at(0.42)} width={w} height={board} rx="0.8" fill={of('board')} />
      <rect x={w * 0.12} y={at(0.58)} width={w * 0.28} height={room * 0.26} fill={of('dark')} />
      <rect x={w * 0.5} y={at(0.58)} width={w * 0.42} height={high} rx="1" fill={of('steel')} />
    </>
  );
}

/** The sensor behind the screen, then the barrel and its glass. */
export function CameraArt({ width: w, height: h }: ArtProps) {
  const wide = Math.min(w - 8, 36);
  const x = (w - wide) / 2;
  return (
    <>
      <rect x={x - 3} width={wide + 6} height={Math.max(3, h * 0.16)} rx="1.5" fill={of('steel')} />
      <rect x={x} y={h * 0.13} width={wide} height={h * 0.87} rx="2.5" fill={of('dark')} />
      <rect
        x={x + 6}
        y={h * 0.2}
        width={wide - 12}
        height={Math.max(1.6, h * 0.05)}
        fill="#8f7cf0"
      />
      {[0.42, 0.6, 0.8].map((at, i) => (
        <ellipse
          key={at}
          cx={w / 2}
          cy={h * at}
          rx={wide * (0.24 + i * 0.07)}
          ry={Math.max(1.5, h * 0.06)}
          fill={of('glass')}
        />
      ))}
      <rect x={x + 1} y={h - 2.8} width={wide - 2} height="2.8" rx="1.2" fill={of('glass')} />
    </>
  );
}

export function PortArt({ width: w, height: h }: ArtProps) {
  return (
    <>
      <rect width={w + 6} height={h} rx={Math.min(6, h / 2.2)} fill={of('steel')} />
      <rect x="6" y={h * 0.18} width={w} height={h * 0.64} rx="2.5" fill="#101113" />
      <rect x="6" y={h * 0.42} width={w * 0.6} height={h * 0.16} fill={of('gold')} />
    </>
  );
}

export function SocketArt({ width: w, height: h }: ArtProps) {
  return (
    <>
      <rect width={w} height={h} rx="2" fill={of('dark')} />
      <rect x="5" y={h * 0.26} width={w} height={h * 0.48} rx="2" fill="#0a0a0b" />
      {[0.28, 0.5, 0.72].map((at) => (
        <rect
          key={at}
          x={w * at}
          y={h * 0.2}
          width="3.4"
          height={h * 0.2}
          rx="1"
          fill={of('gold')}
        />
      ))}
    </>
  );
}

export function StylusArt({ width: w, height: h, design }: ArtProps) {
  const r = Math.min(w, h) / 2;
  return (
    <>
      <circle
        cx={w / 2}
        cy={r}
        r={r - 0.5}
        fill={design.details.keyColour}
        className="stack-line"
      />
      <circle cx={w / 2} cy={r} r={r * 0.45} fill="#17181b" />
    </>
  );
}

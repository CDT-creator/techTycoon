import type { CameraLayout, Circle } from '../../../design/layout';
import type { Hex, PhoneDesign } from '../../../design/types';

/** The cover beside the lens, slid open, with ribs for the thumb. */
export function Lid({ lid, plates, colour, ring }: LidProps) {
  const rail = plates[0];
  if (!lid || !rail) return null;
  return (
    <g>
      <rect
        x={rail.x - rail.width / 2 + 0.75}
        y={-rail.y - rail.height / 2 + 0.75}
        width={rail.width - 1.5}
        height={rail.height - 1.5}
        rx={rail.radius}
        fill="#101114"
      />
      <circle
        cx={lid.x}
        cy={-lid.y}
        r={lid.r}
        fill={colour}
        stroke="#ffffff60"
        strokeWidth="0.35"
      />
      <path
        d={[-1.5, 0, 1.5]
          .map((x) => `M${lid.x + x} ${-lid.y - lid.r * 0.5}V${-lid.y + lid.r * 0.5}`)
          .join('')}
        stroke={ring}
        strokeWidth="0.6"
        strokeLinecap="round"
      />
    </g>
  );
}
interface LidProps extends Pick<CameraLayout, 'lid' | 'plates'> {
  colour: Hex;
  ring: Hex;
}

interface FlashProps extends Circle {
  kind: PhoneDesign['camera']['flash'];
}
/** The light on the back: one lamp, two in one, or the tube of a real camera flash. */
export function FlashMark({ x, y, r, kind }: FlashProps) {
  if (kind === 'xenon') {
    const [w, h] = [r * 1.94, r * 1.24];
    return (
      <g transform={`translate(${x} ${-y})`}>
        <rect
          x={-w / 2}
          y={-h / 2}
          width={w}
          height={h}
          rx="0.8"
          fill="#d9dce0"
          stroke="#00000055"
          strokeWidth="0.3"
        />
        <path d={`M${-w * 0.36} 0H${w * 0.36}`} stroke="#fff" strokeWidth={h * 0.26} />
        <path
          d={`M${-w * 0.42} ${-h * 0.2}V${h * 0.2}M${w * 0.42} ${-h * 0.2}V${h * 0.2}`}
          stroke="#5c6068"
          strokeWidth="0.6"
        />
      </g>
    );
  }
  return (
    <g>
      <circle cx={x} cy={-y} r={r} fill="#fff6da" stroke="#00000040" strokeWidth="0.3" />
      {kind === 'dual' && (
        <path
          d={`M${x} ${-y - r * 0.8}A${r * 0.8} ${r * 0.8} 0 0 1 ${x} ${-y + r * 0.8}Z`}
          fill="#ffcf7a"
        />
      )}
    </g>
  );
}

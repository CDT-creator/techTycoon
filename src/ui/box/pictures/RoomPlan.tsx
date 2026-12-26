import type { PhoneDesign } from '../../../design/types';
import { boxSize } from '../../../three/box/size';
import { inksOf } from './rail';

/** The box from above without its lid, to scale, with the phone lying in it. */
export function RoomPlan({ design }: { design: PhoneDesign }) {
  const { w, h, board, phone, style } = boxSize(design);
  const inks = inksOf(design);
  const across = style === 'tube' ? w : w - board * 2;
  const pad = 0.5;
  return (
    <svg
      className="box-plan"
      viewBox={`${-w / 2 - pad} ${-h / 2 - pad} ${w + pad * 2} ${h + pad * 2}`}
      aria-hidden
    >
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx="0.2" fill={inks.shade} />
      <rect
        x={-across / 2 + 0.06}
        y={-h / 2 + board}
        width={across - 0.12}
        height={h - board * 2}
        fill={design.box.trayColour}
      />
      <rect
        x={-phone.w / 2}
        y={-phone.h / 2}
        width={phone.w}
        height={phone.h}
        rx={phone.r}
        fill={design.frame.colour}
      />
      <rect
        x={-phone.w / 2 + 0.16}
        y={-phone.h / 2 + 0.16}
        width={phone.w - 0.32}
        height={phone.h - 0.32}
        rx={Math.max(0.05, phone.r - 0.16)}
        fill="#111113"
      />
      <path
        d={`M${phone.w / 2} 0H${w / 2 - board}M0 ${-phone.h / 2}V${-h / 2 + board}`}
        stroke={inks.ink}
        strokeWidth="0.18"
      />
    </svg>
  );
}

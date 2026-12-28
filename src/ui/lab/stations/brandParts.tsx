import type { PointerEvent } from 'react';
import { boxOf, point } from '../../../app/turn';
import { sound } from '../../../audio';
import type { Hex, PhoneDesign } from '../../../design/types';
import { BackPattern } from '../pictures/bodyBack';
import { Lenses } from '../../design/pictures/phone';
import { groupKeys } from '../../kit/shared';
import { colourName } from './brandPaints';
import { hasPatterns } from './offers';

export type Painted = 'back' | 'second' | 'frame' | 'keys';
export const PART_NAMES: Record<Painted, string> = {
  back: 'Back',
  second: 'Pattern',
  frame: 'Frame',
  keys: 'Keys',
};
const PARTS = Object.keys(PART_NAMES) as Painted[];
export const colourOf = (d: PhoneDesign, part: Painted): Hex =>
  ({
    back: d.back.colour,
    second: d.back.colour2,
    frame: d.frame.colour,
    keys: d.details.keyColour,
  })[part];

interface PartPickerProps {
  design: PhoneDesign;
  value: Painted;
  onChange(part: Painted): void;
}

/** Which part the brush is over: tap it on the little phone, or by name beside it. */
export function PartPicker({ design, value, onChange }: PartPickerProps) {
  const choose = (part: Painted) => {
    sound('tap');
    onChange(part);
  };
  return (
    <div className="parts-room">
      <div className="parts">
        <LittleBack design={design} value={value} onChoose={choose} />
        <div role="radiogroup" aria-label="Part to paint" onKeyDown={groupKeys}>
          {PARTS.filter((id) => id !== 'second' || hasPatterns(design)).map((id) => (
            <button
              key={id}
              type="button"
              role="radio"
              data-item
              aria-checked={id === value}
              tabIndex={id === value ? 0 : -1}
              onClick={() => choose(id)}
            >
              <i style={{ background: colourOf(design, id) }} />
              <span>
                {PART_NAMES[id]}
                <small>{colourName(colourOf(design, id))}</small>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Share of the little phone, from each side, that counts as its edge. */
const EDGE = 0.16;

/** The top half of the back. Its edge is the frame, and the keys stand out from that. */
function LittleBack({
  design,
  value,
  onChoose,
}: {
  design: PhoneDesign;
  value: Painted;
  onChoose(part: Painted): void;
}) {
  const { width, height, radius } = design.body;
  const { frame, details } = design;
  const tap = (e: PointerEvent<HTMLDivElement>) => {
    const box = boxOf(e.currentTarget);
    const at = point(e);
    const [x, y] = [(at.x - box.left) / box.width, (at.y - box.top) / box.height];
    const side = x < EDGE || x > 1 - EDGE;
    onChoose(side && y > 0.4 && y < 0.85 ? 'keys' : side || y < 0.1 ? 'frame' : 'back');
  };
  // As much of the phone as the picture is tall, so nothing is squashed.
  const seen = (width + 8) * 1.06;
  const view = `${-width / 2 - 4} ${-height / 2 - 4} ${width + 8} ${seen}`;
  return (
    <div className="parts-phone" data-part={value} onPointerUp={tap} aria-hidden>
      <svg viewBox={view}>
        {[-1, 1].map((side) => (
          <rect
            key={side}
            x={side < 0 ? -width / 2 - 1.8 : width / 2 - 3}
            y={-height / 2 + 38}
            width="4.8"
            height={side < 0 ? 26 : 15}
            rx="1.6"
            fill={details.keyColour}
            className="parts-keys"
          />
        ))}
        <rect
          x={-width / 2}
          y={-height / 2}
          width={width}
          height={height}
          rx={radius}
          fill={frame.colour}
          className="parts-frame"
        />
      </svg>
      <BackPattern design={design} inset={3.2} view={[width + 8, seen]} />
      <svg viewBox={view}>
        <Lenses design={design} />
      </svg>
    </div>
  );
}

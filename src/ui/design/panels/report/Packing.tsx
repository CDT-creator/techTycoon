import { memo, useId, useMemo, useState } from 'react';
import type { Figures } from '../../../../design/engineering';
import type { PhoneDesign } from '../../../../design/types';
import { cx, measure, SectionHeading } from '../../../kit';
import { type Block, pack } from '../../packing';

const volume = (n: number) => measure(n, 0.1, 'cm³');
const EDGE = 3;
/** Names short enough to write on the picture. */
const SHORT: Record<string, string> = {
  board: 'Board',
  sound: 'Speakers',
  front: 'Front camera',
  keys: 'Keys',
};
/** Width of a letter at the size used on the picture. */
const LETTER = 3.6;

/** The phone lying open on its side, with every part taking up its true share of the space. */
export const Packing = memo(function Packing(p: {
  body: PhoneDesign['body'];
  space: Figures['space'];
}) {
  const { space } = p;
  const { width: across, height: length, radius } = p.body;
  const [picked, setPicked] = useState<string | null>(null);
  const blocks = useMemo(() => pack(space, length, across), [space, length, across]);
  const spare = space.total - space.used;
  const over = Math.max(length, ...blocks.map((b) => b.x + b.width));
  const full = Math.round((space.used / Math.max(space.total, 0.01)) * 100);
  const steps = new Map(blocks.map((b, i) => [b.id, Math.min(i, 7)]));
  const clip = useId();
  return (
    <section className="design-stack">
      <SectionHeading
        title="Space inside"
        hint={
          spare < 0
            ? `The parts need ${volume(-spare)} more than there is.`
            : `${volume(spare)} to spare, out of ${volume(space.total)}.`
        }
        action={
          <strong className="design-total figure" data-bad={spare < 0 || undefined}>
            {full}%
          </strong>
        }
      />
      <svg
        className="design-pack"
        viewBox={`${-EDGE} ${-EDGE} ${over + EDGE * 2} ${across + EDGE * 2}`}
        role="img"
        aria-label={`The inside is ${full}% full`}
      >
        <rect
          x={-EDGE / 2}
          y={-EDGE / 2}
          width={length + EDGE}
          height={across + EDGE}
          rx={Math.min(radius, across / 2) + EDGE / 2}
          className="design-pack-shell"
        />
        <clipPath id={clip}>
          <rect width={length} height={across} rx={Math.min(radius, across / 2)} />
          <rect x={length - radius} width={over} height={across} />
        </clipPath>
        {blocks.map((b) => (
          <g key={b.id} clipPath={`url(#${clip})`} onPointerDown={() => setPicked(b.id)}>
            <rect
              x={b.x + 0.5}
              y={b.y + 0.5}
              width={Math.max(b.width - 1, 0.2)}
              height={Math.max(b.height - 1, 0.2)}
              rx={1.4}
              data-step={steps.get(b.id)}
              className={cx(
                'design-pack-part',
                b.x + b.width > length + 0.5 && 'design-pack-over',
                picked === b.id && 'design-pack-on',
              )}
            />
            <Name block={b} step={steps.get(b.id)!} />
          </g>
        ))}
        {spare < 0 && (
          <path d={`M${length} ${-EDGE}V${across + EDGE}`} className="design-pack-end" />
        )}
      </svg>
      <ul className="design-pack-key" aria-label="Parts by the space they take">
        {[...blocks]
          .sort((a, b) => b.volume - a.volume)
          .map((b) => (
            <li key={b.id}>
              <button
                type="button"
                aria-pressed={picked === b.id}
                onClick={() => setPicked(picked === b.id ? null : b.id)}
              >
                <i data-step={steps.get(b.id)} />
                <span>{b.label}</span>
                <b className="figure">{volume(b.volume)}</b>
              </button>
            </li>
          ))}
      </ul>
    </section>
  );
});

/** Written on the part itself where there is room for it. */
function Name({ block: b, step }: { block: Block; step: number }) {
  const text = SHORT[b.id] ?? b.label;
  if (b.height < 11 || b.width < text.length * LETTER + 5) return null;
  // The first one starts clear of the round corner.
  return (
    <text x={b.x + (b.x ? 4 : 9)} y={b.y + (b.y ? 8 : 13)} data-step={step}>
      {text}
    </text>
  );
}

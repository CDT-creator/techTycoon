import { Plus } from 'lucide-react';
import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  useLayoutEffect,
  useRef,
} from 'react';
import { point } from '../../../app/turn';
import { sound } from '../../../audio';
import type { Lens } from '../../../design/catalog/types';
import type { Hex } from '../../../design/types';
import { LensPicture } from '../../design/pictures/parts';
import { Icon, onColour } from '../../kit';
import { MOST, shortName } from './opticsRules';

interface LensSlotsProps {
  lenses: Lens[];
  at: number;
  /** What the lenses are set in, and their rings. */
  plate: Hex;
  ring: Hex;
  /** Why no more can be added, in a word or two. */
  full?: string;
  onOpen(i: number): void;
  onAdd(): void;
  onMove(from: number, to: number): void;
}

/**
 * Five places in a row, set in the same colour as on the phone. Tap a lens to change
 * it, or drag it to put it somewhere else.
 */
export function LensSlots({
  lenses,
  at,
  plate,
  ring,
  full,
  onOpen,
  onAdd,
  onMove,
}: LensSlotsProps) {
  const { row, drag, handlers } = useReorder(lenses, onMove);
  const keys = (e: KeyboardEvent, i: number) => {
    const to = i + ({ ArrowLeft: -1, ArrowRight: 1 }[e.key] ?? 0);
    if (!e.shiftKey || to === i || to < 0 || to >= lenses.length) return;
    e.preventDefault();
    onMove(i, to);
  };
  return (
    <div
      ref={row}
      className="optics-slots"
      role="group"
      aria-label="Lenses, main one first. Shift and an arrow key moves one."
      style={{ '--plate': plate, '--on-plate': onColour(plate) } as CSSProperties}
      data-own-drag
      {...handlers}
    >
      {Array.from({ length: MOST }, (_, i) => {
        const lens = lenses[i];
        const next = i === lenses.length;
        const label = lens ? shortName(lens, i) : next ? (full ?? 'Add') : '';
        return (
          <button
            key={i}
            type="button"
            aria-pressed={i === at}
            aria-label={
              lens ? `Lens ${i + 1}: ${lens.name}` : next ? 'Add a lens' : `Place ${i + 1}, empty`
            }
            disabled={!lens && (!next || !!full)}
            onKeyDown={(e) => lens && keys(e, i)}
            onClick={() => {
              // The end of a drag also counts as a click.
              if (!drag.current.on) (lens ? () => onOpen(i) : onAdd)();
              drag.current.on = false;
            }}
          >
            <span>
              {lens ? (
                <LensPicture type={lens.type} size={lens.ring} ring={ring} />
              ) : (
                <i>{next && !full && <Icon of={Plus} size={18} />}</i>
              )}
            </span>
            <small>{label || '\u00a0'}</small>
          </button>
        );
      })}
    </div>
  );
}

/** Dragging a lens along the row. The others make way, and the new order is told at the end. */
function useReorder(lenses: Lens[], onMove: (from: number, to: number) => void) {
  const row = useRef<HTMLDivElement>(null);
  const drag = useRef({ from: -1, to: -1, x: 0, on: false });
  const slots = () => [...row.current!.querySelectorAll<HTMLElement>('button')];
  const settle = () => {
    row.current?.removeAttribute('data-moving');
    for (const slot of slots()) {
      slot.style.transform = '';
      slot.removeAttribute('data-held');
    }
  };
  // The new order is on the page before the next frame, so nothing jumps.
  useLayoutEffect(settle, [lenses]);

  const onPointerDown = (e: PointerEvent) => {
    const from = slots().findIndex((s) => s.contains(e.target as Node));
    drag.current = {
      from: from < lenses.length && e.button === 0 ? from : -1,
      to: from,
      x: point(e).x,
      on: false,
    };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (d.from < 0 || !e.buttons) return;
    const by = point(e).x - d.x;
    if (!d.on) {
      if (Math.abs(by) < 6 || lenses.length < 2) return;
      d.on = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.setAttribute('data-moving', '');
    }
    const all = slots();
    const pitch = all[1]!.offsetLeft - all[0]!.offsetLeft;
    const last = lenses.length - 1;
    const shift = Math.min((last - d.from + 0.3) * pitch, Math.max((-d.from - 0.3) * pitch, by));
    const to = Math.min(last, Math.max(0, d.from + Math.round(shift / pitch)));
    if (to !== d.to) sound('tick');
    d.to = to;
    all.forEach((slot, i) => {
      slot.toggleAttribute('data-held', i === d.from);
      const aside = i > d.from && i <= to ? -1 : i < d.from && i >= to ? 1 : 0;
      slot.style.transform = `translateX(${i === d.from ? shift : aside * pitch}px)`;
    });
  };
  const onPointerUp = () => {
    const { from, to, on } = drag.current;
    drag.current.from = -1;
    if (!on) return;
    if (from === to) settle();
    else onMove(from, to);
  };
  const onPointerCancel = () => {
    drag.current.from = -1;
    settle();
  };
  return { row, drag, handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel } };
}

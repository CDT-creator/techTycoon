import { type PointerEvent, useMemo, useRef, useState } from 'react';
import { boxOf, point } from '../../../app/turn';
import { type Dot, smooth, type Stroke } from './strokes';
import { InkPaths } from './Ink';
import type { Drawing } from './signature';

interface SignaturePadProps {
  strokes: Stroke[];
  onChange(drawing: Drawing): void;
}

/** Pixels between two points worth keeping. Closer ones are only a trembling hand. */
const STEP = 3;
/** Pixels the pen is wide. */
export const PEN = 3.4;
export const smoothed = (strokes: Stroke[]) => strokes.map((s) => smooth(s, 1.5));

/**
 * A line drawn straight off the top or the bottom of the paper was a thumb on its way
 * down the page. Half of all names begin with an upright line, so it takes that much to tell.
 */
const leaves = (from: Dot, to: Dot, height: number) =>
  (to.y < 0 || to.y > height) && Math.abs(to.x - from.x) < Math.abs(to.y - from.y) * 0.5;

/** A piece of paper that takes ink from a finger. */
export function SignaturePad({ strokes, onChange }: SignaturePadProps) {
  const paper = useRef<SVGSVGElement>(null);
  const [drawing, setDrawing] = useState<Stroke | null>(null);
  /** The finger that writes and, once it scrolls the page instead, how far down it was. */
  const finger = useRef<{ id: number; scrolls?: number } | null>(null);
  const dry = useMemo(() => smoothed(strokes), [strokes]);

  const spot = (e: PointerEvent): Dot => {
    const { left, top } = boxOf(paper.current!);
    const at = point(e);
    return { x: at.x - left, y: at.y - top };
  };
  const press = (e: PointerEvent) => {
    if (e.button > 0 || finger.current) return;
    paper.current!.setPointerCapture(e.pointerId);
    finger.current = { id: e.pointerId };
    setDrawing([spot(e)]);
  };
  const move = (e: PointerEvent) => {
    const held = finger.current;
    if (held?.id !== e.pointerId) return;
    if (held.scrolls !== undefined) {
      const { y } = point(e);
      paper.current!.closest('.flight-page')?.scrollBy(0, held.scrolls - y);
      held.scrolls = y;
      return;
    }
    const to = spot(e);
    if (leaves(drawing![0]!, to, boxOf(paper.current!).height)) {
      held.scrolls = point(e).y;
      setDrawing(null);
      return;
    }
    const last = drawing!.at(-1)!;
    if (Math.hypot(to.x - last.x, to.y - last.y) >= STEP) setDrawing([...drawing!, to]);
  };
  const lift = (e: PointerEvent) => {
    if (finger.current?.id !== e.pointerId) return;
    finger.current = null;
    setDrawing(null);
    // A dot belongs over an i. On empty paper it is only a tap.
    if (!drawing || (drawing.length < 2 && !strokes.length)) return;
    const { width, height } = boxOf(paper.current!);
    onChange({ width, height, strokes: [...strokes, drawing] });
  };
  return (
    <svg
      ref={paper}
      className="sign-pad"
      role="img"
      aria-label="Sign here with a finger"
      onPointerDown={press}
      onPointerMove={move}
      onPointerUp={lift}
      onPointerCancel={lift}
    >
      <InkPaths strokes={dry} nib={PEN} />
      {drawing && <InkPaths strokes={smoothed([drawing])} nib={PEN} />}
    </svg>
  );
}

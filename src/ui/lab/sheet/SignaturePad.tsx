import { type PointerEvent, useRef, useState } from 'react';
import { boxOf, point } from '../../../app/turn';
import { smooth, type Stroke } from './ink';
import { InkPaths } from './Ink';

interface SignaturePadProps {
  strokes: Stroke[];
  /** Left out once it is signed: the ink is dry. */
  onChange?(strokes: Stroke[]): void;
}

/** Pixels between two points worth keeping. Closer ones are only a trembling hand. */
const STEP = 3;
const PEN = 3.4;

/** A piece of paper that takes ink from a finger. */
export function SignaturePad({ strokes, onChange }: SignaturePadProps) {
  const paper = useRef<SVGSVGElement>(null);
  const [drawing, setDrawing] = useState<Stroke | null>(null);

  const spot = (e: PointerEvent) => {
    const box = boxOf(paper.current!);
    const at = point(e);
    return { x: at.x - box.left, y: at.y - box.top };
  };
  const press = (e: PointerEvent) => {
    if (e.button > 0 || !onChange) return;
    paper.current!.setPointerCapture(e.pointerId);
    setDrawing([spot(e)]);
  };
  const move = (e: PointerEvent) => {
    if (!drawing) return;
    const to = spot(e);
    const last = drawing.at(-1)!;
    if (Math.hypot(to.x - last.x, to.y - last.y) >= STEP) setDrawing([...drawing, to]);
  };
  const lift = () => {
    if (drawing) onChange?.([...strokes, smooth(drawing, 1.5)]);
    setDrawing(null);
  };
  return (
    <svg
      ref={paper}
      className="sign-pad"
      role="img"
      aria-label={onChange ? 'Sign here with a finger' : 'Your signature'}
      onPointerDown={press}
      onPointerMove={move}
      onPointerUp={lift}
      onPointerCancel={lift}
    >
      <InkPaths strokes={drawing ? [...strokes, smooth(drawing, 1.5)] : strokes} nib={PEN} />
    </svg>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { calmMotion } from '../../kit/shared';
import { boundsOf, inkOf, type Stroke } from './strokes';

/** How thick the pen looks beside the height of the writing. */
const NIB = 0.052;
/** Dots the pen passes in a second when a name writes itself. */
const PACE = 420;

/** Finished writing, made to fit its frame. With `written` it is written while you watch. */
export function Ink({ strokes, written }: { strokes: Stroke[]; written?: boolean }) {
  const [shown, setShown] = useState(written && !calmMotion() ? 0 : 1);
  useEffect(() => {
    if (shown >= 1) return undefined;
    const dots = strokes.reduce((sum, s) => sum + s.length, 0);
    const began = performance.now() - shown * (dots / PACE) * 1000;
    const next = requestAnimationFrame((now) =>
      setShown(Math.min(1, Math.max(0.001, ((now - began) / 1000) * (PACE / dots)))),
    );
    return () => cancelAnimationFrame(next);
  }, [shown, strokes]);
  const { left, top, width, height } = useMemo(() => boundsOf(strokes), [strokes]);
  const nib = Math.max(height, width * 0.3) * NIB;
  return (
    <svg
      className="sign-ink"
      viewBox={`${left - nib} ${top - nib} ${width + nib * 2} ${height + nib * 2}`}
      aria-hidden
    >
      <InkPaths strokes={strokes} nib={nib} shown={shown} />
    </svg>
  );
}

export const InkPaths = (p: { strokes: Stroke[]; nib: number; shown?: number }) =>
  inkOf(p.strokes, p.nib, p.shown).map(({ d, width }) => (
    <path key={width} d={d} strokeWidth={width} />
  ));

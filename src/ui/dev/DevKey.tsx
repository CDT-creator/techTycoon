import { type PointerEvent, useRef, useState } from 'react';
import { appSize, point } from '../../app/turn';
import { openDevPanel } from './open';

/** Half of the key, so that it never leaves the screen. */
const HALF = 26;
/** A finger that moves less than this has only tapped. */
const SLIP = 8;

/** Where the key hangs along the top, as a share of the width. Kept while the game is open. */
let place = 0.47;

/**
 * The small key along the top edge, on every screen of a test company. It is also the mark that this
 * is one. It can be pushed aside where it is in the way.
 */
export function DevKey() {
  const [at, setAt] = useState(place);
  const from = useRef<{ x: number; at: number; moved: boolean } | null>(null);
  const move = (e: PointerEvent) => {
    const { current: held } = from;
    if (!held) return;
    const by = point(e).x - held.x;
    held.moved ||= Math.abs(by) > SLIP;
    if (!held.moved) return;
    const { width } = appSize();
    place = Math.min(1 - HALF / width, Math.max(HALF / width, held.at + by / width));
    setAt(place);
  };
  return (
    <button
      type="button"
      className="dev-key"
      aria-label="Dev mode"
      style={{ left: `${at * 100}%` }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        from.current = { x: point(e).x, at, moved: false };
      }}
      onPointerMove={move}
      onPointerCancel={() => (from.current = null)}
      onClick={() => {
        const pushed = from.current?.moved;
        from.current = null;
        if (!pushed) openDevPanel();
      }}
    >
      <span>Dev</span>
    </button>
  );
}

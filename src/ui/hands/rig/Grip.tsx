import { Hand as HandIcon } from 'lucide-react';
import { type PointerEvent, useRef } from 'react';
import { boxOf, point } from '../../../app/turn';
import type { RigTrial } from '../../../business';
import { Icon } from '../../kit';
import type { Hand } from './hand';

interface GripProps {
  test: RigTrial;
  /** Nobody may take hold of it now. */
  still: boolean;
  /** Nobody has hold of it yet, so it is shown how. */
  shows: boolean;
  /** A first finger comes down. */
  onGrab(): Hand;
  /** The last one is gone: lifted, or taken away by the system, which nobody meant. */
  onLift(how: 'lifted' | 'lost'): void;
  /** It was only touched. */
  onTap(): void;
}

/** So little is not a pull, in pixels. */
const TAP = 9;

/** The air round the phone on the rig, for fingers. Every one of them pulls from where it came down. */
export function Grip({ test, still, shows, onGrab, onLift, onTap }: GripProps) {
  const hand = useRef<Hand | null>(null);
  const fingers = useRef(new Map<number, { x: number; y: number; dx: number; dy: number }>());
  const moved = useRef(false);

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (still && !fingers.current.size) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (!fingers.current.size) {
      hand.current = onGrab();
      moved.current = false;
    }
    fingers.current.set(e.pointerId, { ...point(e), dx: 0, dy: 0 });
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const finger = fingers.current.get(e.pointerId);
    if (!finger) return;
    const at = point(e);
    [finger.dx, finger.dy] = [at.x - finger.x, at.y - finger.y];
    if (Math.hypot(finger.dx, finger.dy) > TAP) moved.current = true;
    const { height } = boxOf(e.currentTarget);
    let [across, low] = [0, 0];
    for (const { dx, dy } of fingers.current.values()) {
      across += dx / height;
      low += dy / height;
    }
    if (moved.current) hand.current?.pull(across, low);
  };
  const up = (how: 'lifted' | 'lost') => (e: PointerEvent<HTMLDivElement>) => {
    if (!fingers.current.delete(e.pointerId) || fingers.current.size) return;
    hand.current = null;
    onLift(how);
    if (how === 'lifted' && !moved.current) onTap();
  };
  return (
    <div
      className="rig-grip"
      data-still={still || undefined}
      aria-hidden
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up('lifted')}
      onPointerCancel={up('lost')}
    >
      {shows && (
        <span className="rig-shows" data-test={test}>
          <Icon of={HandIcon} size={34} />
        </span>
      )}
    </div>
  );
}

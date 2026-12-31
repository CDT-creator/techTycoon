import { type PointerEvent, useEffect, useRef, useState } from 'react';
import { swallowLift } from '../../kit/swallowLift';
import { whileHeld } from '../../kit/whileHeld';

/** Milliseconds a finger has to stay for it to be meant. */
const LONG = 650;

/** A tap does one thing and a long press another. Give null where one of them does nothing. */
export function useHold(onTap: (() => void) | null, onHold: (() => void) | null) {
  const [holding, setHolding] = useState(false);
  const stop = useRef<() => void>(() => undefined);
  /** The finger that holds. Another one beside it changes nothing. */
  const finger = useRef<number | null>(null);
  useEffect(() => () => stop.current(), []);
  const letGo = () => {
    stop.current();
    finger.current = null;
    setHolding(false);
  };
  const lift = (e: PointerEvent) => e.pointerId === finger.current && letGo();
  return {
    holding,
    onPointerDown: (e: PointerEvent) => {
      if (!onHold || finger.current !== null) return;
      finger.current = e.pointerId;
      setHolding(true);
      stop.current = whileHeld(LONG, () => {
        letGo();
        swallowLift();
        onHold();
      });
    },
    onPointerUp: lift,
    onPointerCancel: lift,
    onPointerLeave: lift,
    onContextMenu: (e: { preventDefault(): void }) => e.preventDefault(),
    // On the click, so that a key does the same.
    onClick: () => onTap?.(),
  };
}

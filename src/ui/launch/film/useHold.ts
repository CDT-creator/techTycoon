import { useEffect, useRef, useState } from 'react';

/** Milliseconds a finger has to stay for it to be meant. */
const LONG = 650;
/** Milliseconds after the lift in which the browser still sends its click. */
const CLICK = 350;

/**
 * A long press acts while the finger is still down, and what it leads to comes up under it. The lift is a click
 * on whatever lies there by then, and nobody meant that one.
 */
function letGoInPeace() {
  const swallow = (e: Event) => {
    e.stopPropagation();
    e.preventDefault();
  };
  document.addEventListener('click', swallow, true);
  const over = () =>
    window.setTimeout(() => document.removeEventListener('click', swallow, true), CLICK);
  const ends = ['pointerup', 'pointercancel'] as const;
  const lifted = () => {
    ends.forEach((type) => document.removeEventListener(type, lifted, true));
    over();
  };
  ends.forEach((type) => document.addEventListener(type, lifted, true));
}

/** A tap does one thing and a long press another. Give null where one of them does nothing. */
export function useHold(onTap: (() => void) | null, onHold: (() => void) | null) {
  const [holding, setHolding] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const lift = () => {
    clearTimeout(timer.current);
    setHolding(false);
  };
  return {
    holding,
    onPointerDown: () => {
      if (!onHold) return;
      setHolding(true);
      timer.current = window.setTimeout(() => {
        setHolding(false);
        letGoInPeace();
        onHold();
      }, LONG);
    },
    onPointerUp: lift,
    onPointerCancel: lift,
    onPointerLeave: lift,
    onContextMenu: (e: { preventDefault(): void }) => e.preventDefault(),
    // On the click, so that a key does the same.
    onClick: () => onTap?.(),
  };
}

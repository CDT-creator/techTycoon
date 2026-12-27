import { createContext, type PointerEvent, useContext, useEffect, useRef } from 'react';

/**
 * Rest a finger (or a mouse) on a choice to see what it would do, without making
 * it. The screen supplies `show`: it runs the choice's own action with changes
 * switched off, and keeps what the design would have become.
 */
export interface Peek {
  show(action: () => void): void;
  stop(): void;
}
export const PeekContext = createContext<Peek | null>(null);
/** Told which option a finger rests on, so its words can be shown. Null when it leaves. */
export const RestingContext = createContext<((id: string | null) => void) | null>(null);

const TOUCH = 340;
const MOUSE = 160;
/** A click this soon after a finger's rest belongs to the rest. */
const AFTER = 500;

export function usePeek(action: () => void, id?: string) {
  const peek = useContext(PeekContext);
  const resting = useContext(RestingContext);
  const state = useRef({ timer: 0, on: false, finger: false, rested: -AFTER });
  useEffect(() => {
    const s = state.current;
    return () => clearTimeout(s.timer);
  }, []);
  if (!peek) return {};
  const begin = (wait: number) => {
    clearTimeout(state.current.timer);
    state.current.timer = window.setTimeout(() => {
      state.current.on = true;
      peek.show(action);
      if (id) resting?.(id);
    }, wait);
  };
  const end = () => {
    clearTimeout(state.current.timer);
    if (!state.current.on) return;
    state.current.on = false;
    if (state.current.finger) state.current.rested = performance.now();
    peek.stop();
    resting?.(null);
  };
  return {
    onPointerDown: (e: PointerEvent) => {
      state.current.finger = e.pointerType !== 'mouse';
      if (state.current.finger) begin(TOUCH);
    },
    onPointerEnter: (e: PointerEvent) => e.pointerType === 'mouse' && begin(MOUSE),
    onPointerUp: end,
    onPointerCancel: end,
    onPointerLeave: end,
    onContextMenu: (e: { preventDefault(): void }) => e.preventDefault(),
    /** A long rest was a question, not an answer. A mouse always answers. */
    skipClick: () => performance.now() - state.current.rested < AFTER,
  };
}

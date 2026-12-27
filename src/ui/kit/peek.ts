import { createContext, type PointerEvent, useContext, useEffect, useRef } from 'react';
import { useStable } from './shared';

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

export function usePeek(action: () => void, id?: string) {
  const peek = useContext(PeekContext);
  const resting = useContext(RestingContext);
  const state = useRef({ timer: 0, on: false, finger: false, rested: false });
  const end = useStable(() => {
    const s = state.current;
    clearTimeout(s.timer);
    if (!s.on) return;
    s.on = false;
    s.rested = s.finger;
    peek?.stop();
    resting?.(null);
  });
  // A choice can disappear from under a finger, for example when a key opens another page.
  useEffect(() => end, [end]);
  if (!peek) return {};
  const begin = (wait: number) => {
    clearTimeout(state.current.timer);
    state.current.timer = window.setTimeout(() => {
      state.current.on = true;
      peek.show(action);
      if (id) resting?.(id);
    }, wait);
  };
  return {
    onPointerDown: (e: PointerEvent) => {
      state.current.finger = e.pointerType !== 'mouse';
      // Only the click of the rest itself is skipped. The next tap is an answer, however soon.
      state.current.rested = false;
      if (state.current.finger) begin(TOUCH);
    },
    onPointerEnter: (e: PointerEvent) => e.pointerType === 'mouse' && begin(MOUSE),
    onPointerUp: end,
    onPointerCancel: end,
    onPointerLeave: end,
    onContextMenu: (e: { preventDefault(): void }) => e.preventDefault(),
    /** A long rest was a question, not an answer. A mouse always answers. */
    skipClick: () => state.current.rested,
  };
}

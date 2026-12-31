import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';
import { boxOf, point, watchRoom } from '../../../app/turn';
import { sound } from '../../../audio';
import { useStable } from '../../kit/shared';
import { swallowLift } from '../../kit/swallowLift';
import { whileHeld } from '../../kit/whileHeld';
import './press.css';

interface PressProps {
  /** Milliseconds it has to be held. With 0 a tap is enough. */
  hold: number;
  /** Everything that is agreed to. Once it changes, a press that has begun counts for nothing. */
  terms: string;
  disabled?: boolean;
  /** May say `false` when it was refused after all. Otherwise the button is spent. */
  onDone(): boolean | void;
  children: ReactNode;
}

/** What holds the button: a finger by its number, or a key. */
type Grip = number | 'key';

/**
 * The button that spends most of the money. It has to be held until it is full, so that no finger does it by
 * accident, and it works once. Letting go early costs nothing, and neither does sliding off it.
 */
export function Press({ hold, terms, disabled, onDone, children }: PressProps) {
  const [holding, setHolding] = useState(false);
  const [done, setDone] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const stop = useRef<() => void>(() => undefined);
  const grip = useRef<Grip | null>(null);
  /** What stood on the button when a finger came down on it. */
  const read = useRef<string | null>(null);

  const finish = useStable(() => {
    if (grip.current !== null && grip.current !== 'key') swallowLift();
    letGo();
    setDone(onDone() !== false);
  });
  const letGo = useStable(() => {
    stop.current();
    grip.current = null;
    setHolding(false);
  });
  const begin = (by: Grip) => {
    if (!hold || disabled || done || grip.current !== null) return;
    sound('tick');
    grip.current = by;
    setHolding(true);
    stop.current = whileHeld(hold, finish);
  };
  useEffect(() => letGo, [letGo, terms, disabled]);
  useEffect(() => {
    // Turned away or put aside, the phone shows the button to nobody.
    const unseen = () => document.hidden && letGo();
    document.addEventListener('visibilitychange', unseen);
    const stopWatching = watchRoom(letGo);
    return () => {
      document.removeEventListener('visibilitychange', unseen);
      stopWatching();
    };
  }, [letGo]);

  const lifted = (e: PointerEvent) => e.pointerId === grip.current && letGo();
  const isKey = ({ key }: KeyboardEvent) => key === ' ' || key === 'Enter';
  return (
    <button
      ref={button}
      type="button"
      className="k-btn k-btn-primary market-press"
      disabled={disabled}
      data-holding={holding || undefined}
      data-done={done || undefined}
      style={{ '--hold': `${hold}ms` } as CSSProperties}
      onPointerDown={(e) => {
        if (e.button > 0) return;
        read.current = terms;
        begin(e.pointerId);
      }}
      // A finger keeps telling the button where it is after it has left it, and never says that it has.
      onPointerMove={(e) => !isOver(button.current!, e) && lifted(e)}
      onPointerUp={lifted}
      onPointerCancel={lifted}
      onLostPointerCapture={lifted}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (!hold || !isKey(e)) return;
        e.preventDefault();
        if (!e.repeat) begin('key');
      }}
      onKeyUp={(e) => isKey(e) && letGo()}
      onBlur={letGo}
      onClick={(e) => {
        const byKey = e.detail === 0;
        if (!hold && !done && (byKey || read.current === terms)) finish();
      }}
    >
      <i />
      <span>{children}</span>
    </button>
  );
}

function isOver(button: Element, finger: PointerEvent) {
  const { left, top, right, bottom } = boxOf(button);
  const { x, y } = point(finger);
  return x >= left && x <= right && y >= top && y <= bottom;
}

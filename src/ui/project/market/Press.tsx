import {
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';
import { sound } from '../../../audio';
import './press.css';

interface PressProps {
  /** Milliseconds it has to be held. With 0 a tap is enough. */
  hold: number;
  disabled?: boolean;
  /** May say `false` when it was refused after all. Otherwise the button is spent. */
  onDone(): boolean | void;
  children: ReactNode;
}

/**
 * The button that spends most of the money. It has to be held until it is full, so that no finger does it by
 * accident, and it works once. Letting go early costs nothing.
 */
export function Press({ hold, disabled, onDone, children }: PressProps) {
  const [holding, setHolding] = useState(false);
  const [done, setDone] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const finish = () => {
    setHolding(false);
    setDone(onDone() !== false);
  };
  const begin = (withFinger: boolean) => {
    if (!hold || disabled || done || holding) return;
    sound('tick');
    setHolding(true);
    timer.current = window.setTimeout(() => {
      if (withFinger) swallowLift();
      finish();
    }, hold);
  };
  const stop = () => {
    clearTimeout(timer.current);
    if (holding) setHolding(false);
  };
  const isKey = ({ key }: KeyboardEvent) => key === ' ' || key === 'Enter';
  return (
    <button
      type="button"
      className="k-btn k-btn-primary market-press"
      disabled={disabled}
      data-holding={holding || undefined}
      data-done={done || undefined}
      style={{ '--hold': `${hold}ms` } as CSSProperties}
      onPointerDown={(e) => e.button <= 0 && begin(true)}
      onPointerUp={stop}
      onPointerCancel={stop}
      onPointerLeave={stop}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (!hold || !isKey(e)) return;
        e.preventDefault();
        if (!e.repeat) begin(false);
      }}
      onKeyUp={(e) => isKey(e) && stop()}
      onBlur={stop}
      onClick={() => !hold && !done && finish()}
    >
      <i />
      <span>{children}</span>
    </button>
  );
}

/**
 * The finger still lies there when the next screen comes up. Lifting it counts as a click on whatever is under it
 * by then, and that was meant for nobody. How long after the finger that click comes is up to the browser, so it is
 * waited for until the next touch begins.
 */
function swallowLift() {
  const lifted = new AbortController();
  const { signal } = lifted;
  const swallow = (e: MouseEvent) => {
    // A key that presses a button clicks as well, without a finger.
    if (e.detail === 0) return;
    e.stopPropagation();
    e.preventDefault();
    lifted.abort();
  };
  addEventListener('click', swallow, { capture: true, signal });
  addEventListener('pointerdown', () => lifted.abort(), { capture: true, signal });
}

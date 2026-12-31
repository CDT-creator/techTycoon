import { type KeyboardEvent, useEffect, useRef } from 'react';
import { useStable } from '../kit/shared';
import { readNumber, type Written } from './dialMaths';

interface TypedProps {
  label: string;
  value: number;
  written: Written;
  /** The number in the design's own unit. Null when nothing was typed. */
  onDone(value: number | null): void;
}

/** The figure of a dial while it is being typed, in the unit it is shown in. */
export function DialTyped({ label, value, written, onDone }: TypedProps) {
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => field.current!.select(), []);
  const { unit, shown, meant } = written;
  const opened = String(shown(value));
  const read = () => {
    const text = field.current!.value;
    const typed = text === opened ? null : readNumber(text);
    onDone(typed === null ? null : meant(typed));
  };
  // A finger that comes down elsewhere means the number as it stands there. The field itself would only hear of it
  // once that finger lifts, and by then it may have moved the dial or held a button. Whatever the finger is on begins
  // first, so a button that asks for the old number notices the change.
  const readNow = useStable(read);
  useEffect(() => {
    let soon = 0;
    const elsewhere = (e: PointerEvent) => {
      if (e.target !== field.current) soon = window.setTimeout(readNow, 0);
    };
    document.addEventListener('pointerdown', elsewhere, true);
    return () => {
      clearTimeout(soon);
      document.removeEventListener('pointerdown', elsewhere, true);
    };
  }, [readNow]);
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'Enter') read();
    if (e.key === 'Escape') onDone(null);
  };
  return (
    <span className="dial-typed figure">
      <input
        ref={field}
        aria-label={unit ? `${label} in ${unit}` : label}
        inputMode="decimal"
        enterKeyHint="done"
        autoComplete="off"
        defaultValue={opened}
        onBlur={read}
        onKeyDown={keys}
      />
      {unit}
    </span>
  );
}

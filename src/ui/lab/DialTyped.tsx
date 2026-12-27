import { type KeyboardEvent, useEffect, useRef } from 'react';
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

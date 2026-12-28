import { PencilLine } from 'lucide-react';
import { useState } from 'react';
import { Icon } from '../../kit';
import '../../lab/dial.css';
import { writtenLike } from '../../lab/dialMaths';
import { DialTyped } from '../../lab/DialTyped';

interface TypedProps {
  /** What the number is: "Price in the shop". */
  label: string;
  value: number;
  format(value: number): string;
  /** Called with whatever was typed. Whoever listens keeps it within its limits. */
  onDone(value: number): void;
}

/** The large figure over a dial. A tap on it, and it can be typed. */
export function Typed({ label, value, format, onDone }: TypedProps) {
  const [typing, setTyping] = useState(false);
  if (typing)
    return (
      <DialTyped
        label={label}
        value={value}
        written={writtenLike(String(value))}
        onDone={(typed) => {
          setTyping(false);
          if (typed !== null) onDone(typed);
        }}
      />
    );
  return (
    <button
      type="button"
      className="market-typed figure"
      aria-label={`${label}, ${format(value)}. Type a number`}
      onClick={() => setTyping(true)}
    >
      {format(value)}
      <Icon of={PencilLine} size={14} />
    </button>
  );
}

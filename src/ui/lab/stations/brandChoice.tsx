import type { ReactNode } from 'react';
import { usePeek } from '../../kit';

interface ChoiceButtonProps {
  on: boolean;
  onPick(): void;
  children: ReactNode;
}

/** One of a few. A finger that rests on it tries it on the phone, like any tile in the lab. */
export function ChoiceButton({ on, onPick, children }: ChoiceButtonProps) {
  const { skipClick, ...peek } = usePeek(onPick);
  return (
    <button
      type="button"
      role="radio"
      data-item
      aria-checked={on}
      {...peek}
      onClick={() => !skipClick?.() && onPick()}
    >
      {children}
    </button>
  );
}

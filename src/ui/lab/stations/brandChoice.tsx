import type { ComponentProps } from 'react';
import { Button, usePeek } from '../../kit';

/** A finger that rests on it tries it on the phone, like any tile in the lab. A tap takes it. */
function useChoice(onPick: () => void) {
  const { skipClick, ...peek } = usePeek(onPick);
  return { ...peek, onClick: () => void (skipClick?.() || onPick()) };
}

interface ChoiceButtonProps extends Omit<ComponentProps<'button'>, 'onClick'> {
  on: boolean;
  onPick(): void;
}

/** One of a few. */
export function ChoiceButton({ on, onPick, ...rest }: ChoiceButtonProps) {
  return (
    <button
      type="button"
      role="radio"
      data-item
      aria-checked={on}
      {...rest}
      {...useChoice(onPick)}
    />
  );
}

/** A small button that puts something right. */
export function FixButton({ onPick, children }: { onPick(): void; children: string }) {
  return (
    <Button size="s" {...useChoice(onPick)}>
      {children}
    </Button>
  );
}

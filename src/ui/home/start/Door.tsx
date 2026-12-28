import { useEffect, useState } from 'react';
import { sound } from '../../../audio';
import { calmMotion } from '../../kit/shared';

/** Milliseconds the door takes to swing open before the player is through it. */
const SWING = 520;

/** The way to phones that nobody can build yet: a small door that is never quite shut. */
export function Door({ onOpen }: { onOpen(): void }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return undefined;
    const timer = setTimeout(onOpen, calmMotion() ? 0 : SWING);
    return () => clearTimeout(timer);
    // It opens once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  return (
    <button
      type="button"
      className="start-door"
      data-open={open || undefined}
      onClick={() => {
        sound('lid');
        setOpen(true);
      }}
    >
      <span className="start-door-frame" aria-hidden>
        <i />
      </span>
      <span>
        <b>The door to other years</b>
        <span>Draw a concept of any year. Nobody can build it yet, and nobody can stop you.</span>
      </span>
    </button>
  );
}

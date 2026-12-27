import { TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { sound } from '../../audio';
import { useGame } from '../../state/store';
import { cx, Icon } from '../kit';
import { CodeDialog } from './CodeDialogs';
import './saves.css';

/**
 * Stays in sight for as long as nothing keeps the game, because a message that passes
 * is easily missed. Opens the save code, which is the way to keep it all the same.
 */
export function NotSaved({ className }: { className?: string }) {
  const failed = useGame((s) => s.saveFailed && s.company !== null);
  const [open, setOpen] = useState(false);
  if (!failed) return null;
  return (
    <>
      <button
        type="button"
        className={cx('saves-lost', className)}
        aria-haspopup="dialog"
        onClick={() => {
          sound('open');
          setOpen(true);
        }}
      >
        <Icon of={TriangleAlert} size={16} />
        Not being saved
      </button>
      {open && <CodeDialog onClose={() => setOpen(false)} />}
    </>
  );
}

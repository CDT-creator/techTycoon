import { ArrowLeft, Ellipsis, Pencil, Redo2, Undo2 } from 'lucide-react';
import { memo, useEffect } from 'react';
import { sound } from '../../audio';
import { useGame } from '../../state/store';
import { Icon, IconButton } from '../kit';
import { leave } from './usePhoneActions';

interface TopBarProps {
  name: string;
  year: number;
  onName(): void;
  onMenu(): void;
}

const undo = () => {
  sound('undo');
  useGame.getState().undo();
};
const redo = () => {
  sound('undo');
  useGame.getState().redo();
};

/** Set straight on the backdrop: where you are, what it is called, and a way back. */
export const TopBar = memo(function TopBar({ name, year, onName, onMenu }: TopBarProps) {
  const canUndo = useGame((s) => s.past.length > 0);
  const canRedo = useGame((s) => s.future.length > 0);
  useUndoKeys();
  return (
    <header className="design-bar">
      <IconButton label="Back" icon={ArrowLeft} onClick={leave} />
      <button type="button" className="design-name" onClick={onName}>
        <h1>{name}</h1>
        <span className="figure">
          {year}
          <Icon of={Pencil} size={13} />
          <span className="visually-hidden">Change the name and year</span>
        </span>
      </button>
      <IconButton label="Undo" icon={Undo2} disabled={!canUndo} onClick={undo} />
      <IconButton label="Redo" icon={Redo2} disabled={!canRedo} onClick={redo} />
      <IconButton label="More" icon={Ellipsis} aria-haspopup="dialog" onClick={onMenu} />
    </header>
  );
});

/** Control or Command with Z, except while writing. */
function useUndoKeys() {
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      const writing = (e.target as Element).closest?.('input, textarea, [aria-modal]');
      if (writing || !(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z') return;
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
    };
    addEventListener('keydown', keys);
    return () => removeEventListener('keydown', keys);
  }, []);
}

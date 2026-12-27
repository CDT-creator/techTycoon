import { ArrowLeft, Redo2, Undo2 } from 'lucide-react';
import { useEffect } from 'react';
import { sound } from '../../audio';
import type { PhoneDesign } from '../../design/types';
import { type GameState, useGame } from '../../state/store';
import { Tool } from '../device/Tool';
import { IconButton } from '../kit';

/**
 * The history is shared with the phone designer. Only steps that change this box
 * are offered here, so undoing never alters a phone the player cannot see.
 */
const steps = (way: 'past' | 'future', design: PhoneDesign) => (s: GameState) => {
  const next = s[way].at(-1)?.design;
  return next?.id === design.id && JSON.stringify(next.box) !== JSON.stringify(design.box);
};
const step = (way: 'undo' | 'redo') => {
  sound('undo');
  useGame.getState()[way]();
};

export function BoxBar({ design }: { design: PhoneDesign }) {
  const back = useGame((s) => s.back);
  const canUndo = useGame(steps('past', design));
  const canRedo = useGame(steps('future', design));
  useEffect(() => {
    /** Control or Command with Z, except while writing. */
    const keys = (e: KeyboardEvent) => {
      const writing = (e.target as Element).closest?.('input, textarea, [aria-modal]');
      if (writing || !(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z') return;
      e.preventDefault();
      if (e.shiftKey ? canRedo : canUndo) step(e.shiftKey ? 'redo' : 'undo');
    };
    addEventListener('keydown', keys);
    return () => removeEventListener('keydown', keys);
  }, [canUndo, canRedo]);
  return (
    <header className="design-bar">
      <IconButton label="Back" icon={ArrowLeft} word="Back" onClick={back} />
      <div className="design-name box-name">
        <h1>{design.name}</h1>
        <span>The box</span>
      </div>
      <Tool icon={Undo2} label="Undo" disabled={!canUndo} onClick={() => step('undo')} />
      <Tool icon={Redo2} label="Redo" disabled={!canRedo} onClick={() => step('redo')} />
    </header>
  );
}

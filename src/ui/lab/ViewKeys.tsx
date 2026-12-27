import { Ellipsis, type LucideIcon, Redo2, Undo2 } from 'lucide-react';
import { memo, useEffect } from 'react';
import { sound } from '../../audio';
import { useGame } from '../../state/store';
import type { Focus } from '../../three/phone/model';
import { PhoneApart, PhoneBack, PhoneEdge, PhoneFront } from '../design/icons';
import { Icon } from '../kit';

const VIEWS: { focus: Focus; label: string; icon: LucideIcon }[] = [
  { focus: 'front', label: 'Front', icon: PhoneFront },
  { focus: 'back', label: 'Back', icon: PhoneBack },
  { focus: 'profile', label: 'Edge', icon: PhoneEdge },
  { focus: 'inside', label: 'Inside', icon: PhoneApart },
];

interface ViewKeysProps {
  focus: Focus;
  turnTo(focus: Focus): void;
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

/** The column between the phone and the controls: steps back, and four ways to look at it. */
export const ViewKeys = memo(function ViewKeys({ focus, turnTo, onMenu }: ViewKeysProps) {
  const canUndo = useGame((s) => s.past.length > 0);
  const canRedo = useGame((s) => s.future.length > 0);
  useUndoKeys();
  const tool = (label: string, icon: LucideIcon, run: () => void, able = true) => (
    <button type="button" disabled={!able} onClick={run}>
      <Icon of={icon} size={20} />
      <span>{label}</span>
    </button>
  );
  return (
    <div className="lab-tools">
      <div>
        {tool('More', Ellipsis, onMenu)}
        {tool('Undo', Undo2, undo, canUndo)}
        {tool('Redo', Redo2, redo, canRedo)}
      </div>
      <div role="group" aria-label="View">
        {VIEWS.map((v) => {
          const on = v.focus === focus;
          return (
            <button
              key={v.focus}
              type="button"
              aria-pressed={on}
              onClick={() => {
                sound(v.focus === 'inside' ? (on ? 'close' : 'open') : 'tap');
                turnTo(on ? 'whole' : v.focus);
              }}
            >
              <Icon of={v.icon} size={20} />
              <span>{v.label}</span>
            </button>
          );
        })}
      </div>
    </div>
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

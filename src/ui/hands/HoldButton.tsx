import { Hand } from 'lucide-react';
import { sound } from '../../audio';
import { useGame } from '../../state/store';
import { Icon } from '../kit';

/** For the garage: takes a phone of one's own into the hand. A bare button, to be dressed where it stands. */
export function HoldButton({ id, className }: { id: string; className?: string }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        sound('open');
        useGame.getState().go({ name: 'hands', id });
      }}
    >
      <Icon of={Hand} size={20} />
      Hold it
    </button>
  );
}

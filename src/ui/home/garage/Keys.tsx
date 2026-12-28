import { ClipboardList, NotebookText, Package, Scale } from 'lucide-react';
import { sound } from '../../../audio';
import type { Progress } from '../../../business';
import type { PhoneDesign } from '../../../design/types';
import { HoldButton } from '../../hands/HoldButton';
import { Icon } from '../../kit';
import { go, openPage } from './go';

/** From here on it can be switched on, so somebody can take it into the hand. */
export const WORKS: Progress['shows'][] = ['screen', 'body', 'boxed'];

interface KeysProps {
  design: PhoneDesign;
  onJob: (() => void) | null;
  /** There is one that works, and not only a drawing. */
  works: boolean;
}

/** What else can be done with the phone on the bench. */
export function Keys({ design, onJob, works }: KeysProps) {
  const { id, name } = design;
  return (
    <div className="garage-keys" role="group" aria-label={name}>
      {onJob && (
        <button
          type="button"
          onClick={() => {
            sound('open');
            onJob();
          }}
        >
          <Icon of={ClipboardList} size={20} />
          Job sheet
        </button>
      )}
      {works && <HoldButton id={id} />}
      <button type="button" onClick={() => openPage(design)}>
        <Icon of={NotebookText} size={20} />
        Its page
      </button>
      <button type="button" onClick={() => go({ name: 'box', id })}>
        <Icon of={Package} size={20} />
        Its box
      </button>
      <button type="button" onClick={() => go({ name: 'compare', ids: [id] })}>
        <Icon of={Scale} size={20} />
        Compare
      </button>
    </div>
  );
}

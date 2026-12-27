import { Hand, MousePointer2 } from 'lucide-react';
import { useEffect } from 'react';
import { create } from 'zustand';
import { Icon } from '../kit';
import { useTrying } from './trying';

const KEY = 'tech-tycoon/has-rested';
const known = () => {
  try {
    return localStorage.getItem(KEY) === 'yes';
  } catch {
    return false;
  }
};
const useLearned = create<{ yes: boolean }>()(() => ({ yes: known() }));

/** Whether the player points with something that can hover, such as a mouse. */
const mouse = globalThis.matchMedia?.('(hover: hover) and (pointer: fine)').matches;

/** Says once how a choice can be tried. It goes for good when the player has done it. */
export function RestHint() {
  const learned = useLearned((s) => s.yes);
  const trying = useTrying((s) => s.phone !== null);
  useEffect(() => {
    if (!trying || learned) return;
    try {
      localStorage.setItem(KEY, 'yes');
    } catch {
      // Then it says so again next time.
    }
    // Once the finger is up, or the cards would move from under it.
    return () => useLearned.setState({ yes: true });
  }, [trying, learned]);
  if (learned) return null;
  return (
    <p className="lab-hint">
      <Icon of={mouse ? MousePointer2 : Hand} size={16} />
      {mouse
        ? 'Point at one to try it. Click to choose.'
        : 'Rest a finger to try one. Tap to choose.'}
    </p>
  );
}

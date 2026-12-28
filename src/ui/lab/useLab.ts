import { useCallback, useEffect } from 'react';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import type { EditPhone } from '../design/panel';
import { editOrSay } from '../design/refused';
import type { Peek } from '../kit';
import { showOutcome, takeOutcome, trialNow, tryOn, useTrying } from './trying';

const peek: Peek = { show: showOutcome, stop: () => tryOn(null) };

/**
 * Changes to one phone, and a look at changes that have not been made. While a
 * choice is only being tried, `edit` works out the result and keeps it aside.
 */
export function useLab(design: PhoneDesign) {
  const { id } = design;
  const edit: EditPhone = useCallback(
    (change, group, note) => {
      if (!trialNow()) {
        tryOn(null);
        editOrSay(id, change, group, note);
        return;
      }
      const now = useGame.getState().designs.find((d) => d.id === id);
      if (now) takeOutcome(change(now));
    },
    [id],
  );
  // Another phone, or none at all.
  useEffect(() => () => tryOn(null), [id]);
  const tried = useTrying((s) => s.phone);
  return { edit, peek, peeked: tried?.id === id ? tried : null };
}

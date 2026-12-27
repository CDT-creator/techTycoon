import { useCallback, useMemo, useRef, useState } from 'react';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import type { EditPhone } from '../design/panel';
import type { Peek } from '../kit';

/**
 * Changes to one phone, and a look at changes that have not been made. While a
 * choice is only being peeked at, `edit` works out the result and keeps it aside.
 */
export function useLab(design: PhoneDesign) {
  const { id } = design;
  const [peeked, setPeeked] = useState<PhoneDesign | null>(null);
  const dry = useRef(false);
  const edit: EditPhone = useCallback(
    (change, group, note) => {
      if (!dry.current) {
        setPeeked(null);
        useGame.getState().edit(id, change, group, note);
        return;
      }
      const now = useGame.getState().designs.find((d) => d.id === id);
      if (now) setPeeked(change(now));
    },
    [id],
  );
  const peek: Peek = useMemo(
    () => ({
      show(action) {
        dry.current = true;
        try {
          action();
        } finally {
          dry.current = false;
        }
      },
      stop: () => setPeeked(null),
    }),
    [],
  );
  return { edit, peek, peeked };
}

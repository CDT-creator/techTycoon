import { useEffect } from 'react';
import type { Hex } from '../../design/types';
import { onColour } from '../kit';

/**
 * Tries a company colour on the buttons before it is saved. The app sets the
 * saved one, so `usual` is what to go back to if this one is not kept.
 */
export function useAccent(colour: Hex, usual?: Hex) {
  useEffect(() => paint(colour), [colour]);
  useEffect(
    () => () => {
      if (usual) paint(usual);
    },
    [usual],
  );
}

function paint(colour: Hex) {
  const root = document.documentElement.style;
  root.setProperty('--accent', colour);
  root.setProperty('--on-accent', onColour(colour));
}

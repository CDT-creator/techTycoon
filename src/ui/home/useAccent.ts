import { useEffect } from 'react';
import type { Hex } from '../../design/types';
import { wearAccent } from '../kit';

/**
 * Tries a company colour on the buttons before it is saved. The app sets the
 * saved one, so `usual` is what to go back to if this one is not kept.
 */
export function useAccent(colour: Hex, usual?: Hex) {
  useEffect(() => wearAccent(colour), [colour]);
  useEffect(
    () => () => {
      if (usual) wearAccent(usual);
    },
    [usual],
  );
}

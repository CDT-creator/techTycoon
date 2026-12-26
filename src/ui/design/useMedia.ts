import { useCallback, useSyncExternalStore } from 'react';

export function useMedia(query: string): boolean {
  const watch = useCallback(
    (fn: () => void) => {
      const list = matchMedia(query);
      list.addEventListener('change', fn);
      return () => list.removeEventListener('change', fn);
    },
    [query],
  );
  return useSyncExternalStore(watch, () => matchMedia(query).matches);
}

/** Room for the panel beside the phone instead of under it. */
export const WIDE = '(min-width: 640px) and (min-aspect-ratio: 1/1)';
/** Tall as well as wide: a desktop or a tablet on its side, with room to show everything. */
export const DESK = '(min-width: 900px) and (min-height: 600px) and (min-aspect-ratio: 1/1)';
/** So little height that the panel needs a larger share of it. */
export const SHORT = '(max-height: 700px)';

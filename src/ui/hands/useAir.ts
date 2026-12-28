import { useEffect, useRef } from 'react';
import { useStudio } from '../../app/studio';
import { boxOf, useAppSize } from '../../app/turn';

/** Keeps the 3D phone in the part of the screen that `.lab-air` leaves free. Put the ref on the screen. */
export function useAir<T extends HTMLElement = HTMLDivElement>() {
  const root = useRef<T>(null);
  const { studio } = useStudio();
  const size = useAppSize();
  // Not before the last screen has tidied up, which clears the room it had kept free.
  useEffect(() => {
    const air = root.current?.querySelector('.lab-air');
    if (!studio || !air) return undefined;
    const [all, free] = [boxOf(root.current!), boxOf(air)];
    studio.setPadding(
      free.top - all.top,
      all.bottom - free.bottom,
      free.left - all.left,
      all.right - free.right,
    );
    return () => studio.setPadding(0, 0);
  }, [studio, size]);
  return root;
}

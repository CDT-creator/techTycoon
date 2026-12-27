import { type RefObject, useEffect, useLayoutEffect } from 'react';
import { useStudio } from '../../app/studio';
import { appSize, boxOf, useAppSize } from '../../app/turn';

/** Keeps the product inside an empty element of the layout, wherever that ends up on the screen. */
export function useAir(ref: RefObject<HTMLElement | null>) {
  const { studio } = useStudio();
  const size = useAppSize();
  useLayoutEffect(() => {
    if (!studio || !ref.current) return undefined;
    const air = ref.current;
    const place = () => {
      const { left, top, right, bottom } = boxOf(air);
      const { width, height } = appSize();
      studio.setPadding(top, height - bottom, left, width - right);
    };
    const watch = new ResizeObserver(place);
    watch.observe(air);
    place();
    return () => watch.disconnect();
  }, [studio, ref, size]);
  // Leave the set as it was found.
  useEffect(() => () => studio?.setPadding(0, 0), [studio]);
}

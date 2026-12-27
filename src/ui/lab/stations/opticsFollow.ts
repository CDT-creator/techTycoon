import { type RefObject, useEffect } from 'react';
import { boxOf } from '../../../app/turn';
import type { Focus } from '../../../three/phone/model';
import { useStable } from '../../kit/shared';

/**
 * Turns the stage as the page is scrolled, on a page about two parts of the phone: to
 * `below` once the heading of the second half is in the upper part of the panel, and back
 * to `above` when it leaves. What is being chosen is what is looked at.
 */
export function useFollow(
  heading: RefObject<HTMLElement | null>,
  look: (focus: Focus) => void,
  above: Focus,
  below: Focus,
) {
  const turn = useStable((second: boolean) => look(second ? below : above));
  useEffect(() => {
    const panel = heading.current!.closest<HTMLElement>('.lab-side-body')!;
    let second = false;
    const follow = () => {
      const [top, { top: from, height }] = [boxOf(heading.current!).top, boxOf(panel)];
      const now = top < from + height * 0.55;
      if (now !== second) turn((second = now));
    };
    panel.addEventListener('scroll', follow, { passive: true });
    return () => panel.removeEventListener('scroll', follow);
  }, [heading, turn]);
}

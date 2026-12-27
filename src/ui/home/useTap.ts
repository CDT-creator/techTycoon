import { type RefObject, useEffect } from 'react';
import { useStudio } from '../../app/studio';
import { boxOf, point } from '../../app/turn';
import { useStable } from '../kit/shared';

/** Pixels a finger may drift and still count as a tap. More is turning the product. */
const DRIFT = 8;

/**
 * A tap on the product, or anywhere on the set when no element says where it stands.
 * It waits for the click, which is the last thing a tap sends: acting any sooner puts
 * the next screen under the finger, and the click then presses a button of that.
 */
export function useTap(where: RefObject<HTMLElement | null> | null, run: (() => void) | null) {
  const { studio } = useStudio();
  const tapped = useStable(() => run?.());
  useEffect(() => {
    if (!studio) return undefined;
    const canvas = studio.renderer.domElement;
    let from = { x: 0, y: 0 };
    const down = (e: PointerEvent) => {
      from = point(e);
    };
    const click = (e: MouseEvent) => {
      const { x, y } = point(e);
      if (Math.hypot(x - from.x, y - from.y) >= DRIFT) return;
      const box = where?.current && boxOf(where.current);
      if (box && (x < box.left || x > box.right || y < box.top || y > box.bottom)) return;
      tapped();
    };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('click', click);
    return () => {
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('click', click);
    };
  }, [studio, where, tapped]);
}

import { type RefObject, useLayoutEffect } from 'react';
import { useAppSize } from '../../../app/turn';

/** How far the letters may shrink before a paper is rather too long, and by how much at a time. */
const LEAST = 0.84;
const STEP = 0.04;
/** Pixels between the foot of a paper and the button under it. */
const AIR = 6;

/**
 * Prints the paper on top a little smaller when it would run under the button. That happens with long names,
 * with letters wider than ours, and on the flattest phones. `text` is whatever it is printed from.
 */
export function useFit(desk: RefObject<HTMLElement | null>, text: unknown) {
  const { width, height } = useAppSize();
  useLayoutEffect(() => {
    const paper = desk.current?.querySelector<HTMLElement>('.papers-piece:not([inert])');
    const cutting = paper?.querySelector<HTMLElement>('.cutting');
    const button = desk.current?.querySelector<HTMLElement>('.papers-next');
    if (!paper || !cutting || !button) return;
    cutting.style.removeProperty('--type');
    const room = button.offsetTop - paper.offsetTop - AIR;
    const usual = Number(getComputedStyle(cutting).getPropertyValue('--type')) || 1;
    for (let type = usual; paper.offsetHeight > room && type > usual * LEAST; type -= STEP)
      cutting.style.setProperty('--type', String(type - STEP));
  }, [desk, text, width, height]);
}

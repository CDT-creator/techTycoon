import { useSyncExternalStore } from 'react';

/**
 * The game is played with the phone held sideways. On a phone that will not turn
 * its picture, the whole game is drawn a quarter turn round instead. Anything that
 * reads a finger or measures an element asks here, so it works either way.
 */
interface Size {
  width: number;
  height: number;
}
let turned = false;
let size: Size = { width: 1, height: 1 };
const watchers = new Set<() => void>();

export const isTurned = () => turned;
export const appSize = () => size;

/** Set by the frame round the whole game whenever its room changes. */
export function setRoom(next: Size, isRound: boolean) {
  if (next.width === size.width && next.height === size.height && isRound === turned) return;
  size = next;
  turned = isRound;
  watchers.forEach((fn) => fn());
}
const watch = (fn: () => void) => {
  watchers.add(fn);
  return () => watchers.delete(fn);
};
export const useAppSize = () => useSyncExternalStore(watch, appSize);

/** Where a finger is, in the game's own directions. */
export const point = (e: { clientX: number; clientY: number }) =>
  turned ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY };

/** Where an element is, in the game's own directions. */
export function boxOf(el: Element) {
  const r = el.getBoundingClientRect();
  if (!turned)
    return {
      left: r.left,
      top: r.top,
      right: r.right,
      bottom: r.bottom,
      width: r.width,
      height: r.height,
    };
  return {
    left: r.top,
    top: innerWidth - r.right,
    right: r.bottom,
    bottom: innerWidth - r.left,
    width: r.height,
    height: r.width,
  };
}

/** Understands `(min-width: 640px)`, `(max-height: ...)` and `(min-aspect-ratio: 1/1)`, joined by `and`. */
export function fits(query: string, { width, height }: Size): boolean {
  return [
    ...query.matchAll(/\((min|max)-(width|height|aspect-ratio):\s*([\d.]+)(?:px|\/1)\)/g),
  ].every(([, end, what, text]) => {
    const have = what === 'width' ? width : what === 'height' ? height : width / height;
    return end === 'min' ? have >= Number(text) : have <= Number(text);
  });
}
/** Like a media query, but about the room the game has, not the browser window. */
export const useMedia = (query: string) => useSyncExternalStore(watch, () => fits(query, size));

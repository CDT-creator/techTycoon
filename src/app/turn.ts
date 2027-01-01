import { useEffect, useLayoutEffect, useSyncExternalStore } from 'react';
import { device } from './device';

/**
 * The game is played with the phone held sideways. On a phone that will not turn
 * its picture, the whole game is drawn a quarter turn round instead, and on a large
 * screen it is drawn larger. Anything that reads a finger or measures an element
 * asks here, so it works either way. One screen is held upright: see `useUpright`.
 */
export interface Size {
  width: number;
  height: number;
}
export interface Room extends Size {
  turned: boolean;
  /** How much larger than usual the game is drawn. */
  scale: number;
}

/** Upright and narrower than this, it is a phone that has not been turned. */
const PHONE = 600;
export const isUpright = ({ width, height }: Size) => width < height && width < PHONE;
/** Lower than this, a wide window is a phone that lies on its side. */
export const isLying = ({ width, height }: Size) => width > height && height < PHONE;

/** From this size on the game no longer gets more room, but a larger picture. */
const DESK: Size = { width: 1067, height: 600 };
const LARGEST = 1.6;

/** The room the game has in a window, in its own pixels and directions. */
export function roomIn(window: Size, turned: boolean): Room {
  const [across, down] = turned ? [window.height, window.width] : [window.width, window.height];
  const scale = Math.max(1, Math.min(across / DESK.width, down / DESK.height, LARGEST));
  return { width: across / scale, height: down / scale, turned, scale };
}

/** How the frame is laid over the window. */
export const transformOf = ({ height, turned, scale }: Room) =>
  turned
    ? `translateX(${height * scale}px) rotate(90deg) scale(${scale})`
    : scale === 1
      ? undefined
      : `scale(${scale})`;

let room: Room = { width: 1, height: 1, turned: false, scale: 1 };
const watchers = new Set<() => void>();

export const appRoom = () => room;
export const appSize = (): Size => room;

/** Set by the frame round the whole game whenever its room changes, but never while drawing. */
export function setRoom(next: Room) {
  if (
    next.width === room.width &&
    next.height === room.height &&
    next.turned === room.turned &&
    next.scale === room.scale
  )
    return;
  room = next;
  watchers.forEach((fn) => fn());
}
export const watchRoom = (fn: () => void) => {
  watchers.add(fn);
  return () => {
    watchers.delete(fn);
  };
};

/** How many screens are open that are made for a phone held upright. */
let standing = 0;
const stand = (by: 1 | -1) => {
  standing += by;
  watchers.forEach((fn) => fn());
};
export const useMayStand = () => useSyncExternalStore(watchRoom, () => standing > 0);
/**
 * While a screen that calls this is open, nobody is asked to turn an upright phone, and nothing is drawn turned. The
 * app turns its picture upright by itself, or lets it follow the player's hand as long as `free` says so.
 */
export function useUpright(free: boolean) {
  useLayoutEffect(() => {
    stand(1);
    return () => stand(-1);
  }, []);
  useEffect(() => device()?.hold(free ? 'free' : 'upright'), [free]);
  useEffect(() => () => device()?.hold('sideways'), []);
}

export const useAppRoom = () => useSyncExternalStore(watchRoom, appRoom);
export const useAppSize = (): Size => useAppRoom();

/** Where a finger is, in the game's own directions and pixels. */
export const point = (e: { clientX: number; clientY: number }) => {
  const { height, turned, scale } = room;
  // Turned, the height of the game lies along the width of the window.
  const [x, y] = turned ? [e.clientY, height * scale - e.clientX] : [e.clientX, e.clientY];
  return { x: x / scale, y: y / scale };
};

/** Where an element is, in the game's own directions and pixels. */
export function boxOf(el: Element) {
  const r = el.getBoundingClientRect();
  const { turned, scale } = room;
  const [left, top, width, height] = turned
    ? [r.top, room.height * scale - r.right, r.height, r.width]
    : [r.left, r.top, r.width, r.height];
  return {
    left: left / scale,
    top: top / scale,
    right: (left + width) / scale,
    bottom: (top + height) / scale,
    width: width / scale,
    height: height / scale,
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
export const useMedia = (query: string) => useSyncExternalStore(watchRoom, () => fits(query, room));

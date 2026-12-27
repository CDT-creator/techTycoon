import type { Size } from './turn';

/**
 * The page as the browser lays it out. `innerWidth` will not do: when a phone is
 * turned, the old width still hangs over the edge for a moment, the browser zooms
 * out to show it, and `innerWidth` then reports the zoomed-out size.
 */
export const readWindow = (): Size => {
  const { clientWidth, clientHeight } = document.documentElement;
  return { width: clientWidth, height: clientHeight };
};

/** Whether the player is writing on a device that brings up its own keyboard for it. */
export const writing = () =>
  matchMedia('(pointer: coarse)').matches &&
  !!document.activeElement?.matches('input, textarea, [contenteditable]');

/**
 * An on-screen keyboard makes the window lower and nothing else, and only while
 * somebody writes. The window is then not a smaller screen, and not a turned one.
 */
export const keyboardUp = (now: Size, before: Size, isWriting: boolean) =>
  isWriting && now.width === before.width && now.height < before.height;

/** Slides the game until the field in use is clear of the keyboard. */
export const showField = () =>
  document.activeElement?.scrollIntoView({ block: 'center', inline: 'nearest' });

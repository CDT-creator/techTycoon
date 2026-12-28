import { useSyncExternalStore } from 'react';

/** Where dialogs go: inside the frame of the game, so they turn with it. */
export const overlay = () => document.querySelector<HTMLElement>('.app') ?? document.body;

/** How many things lie over the game that have to be answered or closed first. */
let over = 0;
const watchers = new Set<() => void>();
const count = (by: number) => {
  over += by;
  watchers.forEach((fn) => fn());
};

/**
 * Everything behind something that has to be answered first is switched off, for
 * fingers, keys and screen readers alike. Returns what switches it on again. Messages
 * stay on: they stand in front, and may be about what is being answered.
 */
export function switchOffBehind(front: Element): () => void {
  const behind = [...overlay().children].filter(
    (el) => el !== front && !el.matches('.k-toasts, [inert]'),
  );
  behind.forEach((el) => el.setAttribute('inert', ''));
  count(1);
  return () => {
    behind.forEach((el) => el.removeAttribute('inert'));
    count(-1);
  };
}

/** Whether something lies over the game now. The clock of the company stands still then. */
export const useCovered = () =>
  useSyncExternalStore(
    (fn) => {
      watchers.add(fn);
      return () => watchers.delete(fn);
    },
    () => over > 0,
  );

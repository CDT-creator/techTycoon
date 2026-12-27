/** Where dialogs go: inside the frame of the game, so they turn with it. */
export const overlay = () => document.querySelector<HTMLElement>('.app') ?? document.body;

/**
 * Everything behind something that has to be answered first is switched off, for
 * fingers, keys and screen readers alike. Returns what switches it on again.
 */
export function switchOffBehind(front: Element): () => void {
  const behind = [...overlay().children].filter((el) => el !== front && !el.hasAttribute('inert'));
  behind.forEach((el) => el.setAttribute('inert', ''));
  return () => behind.forEach((el) => el.removeAttribute('inert'));
}

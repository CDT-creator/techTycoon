/**
 * Two quick taps on one spot are meant for what stood there first. When the first
 * tap has brought a new bench, page or step under the finger, the second one would
 * press something the player has never seen, so it is let go by.
 */
export interface Press {
  at: number;
  x: number;
  y: number;
}
/** Milliseconds between two taps of a quick hand, and pixels it may drift between them. */
const QUICK = 450;
const NEAR = 32;
/** Pixels a finger may slide and still have tapped. */
const STILL = 10;

export const isSecondTap = (first: Press | null, next: Press) =>
  !!first && next.at - first.at < QUICK && Math.hypot(next.x - first.x, next.y - first.y) < NEAR;

/** What can be pressed. `data-press` marks things that read the finger themselves, such as a dial. */
const CONTROL = 'button, a, label, input, select, textarea, [data-press]';
/** A button that says something else now is another button, even in the same place on the page. */
const wordsOf = (el: Element) =>
  el.matches('button, a') ? `${el.getAttribute('aria-label') ?? ''}${el.textContent}` : '';

export function listenForEchoes(target: Window): () => void {
  interface Tap extends Press {
    on: Element;
    words: string;
  }
  /** What the finger is on now, and what it tapped before. */
  let down: Tap | null = null;
  let first: Tap | null = null;
  let letBy = false;

  const press = (e: PointerEvent) => {
    const now = { at: e.timeStamp, x: e.clientX, y: e.clientY };
    letBy = false;
    down = null;
    if (first && isSecondTap(first, now)) {
      const { on, words } = first;
      const gone = !document.elementsFromPoint(now.x, now.y).includes(on);
      letBy = gone || wordsOf(on) !== words;
    }
    if (letBy) return stop(e);
    const on = e.target instanceof Element && (e.target.closest(CONTROL) ?? e.target);
    if (on) down = { ...now, on, words: wordsOf(on) };
    return undefined;
  };
  const lift = (e: PointerEvent) => {
    if (letBy) return stop(e);
    // A swipe is no tap: two quick ones on a list or a dial are both meant.
    const still = down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < STILL;
    first = still ? down : null;
    return undefined;
  };
  const stop = (e: Event) => {
    if (!letBy) return;
    // Pressing a key on a keyboard also clicks, without a finger.
    if (e instanceof MouseEvent && e.type === 'click' && e.detail === 0) return;
    e.stopImmediatePropagation();
    e.preventDefault();
  };
  const rest = ['pointermove', 'mousedown', 'click', 'dblclick'] as const;
  target.addEventListener('pointerdown', press, true);
  target.addEventListener('pointerup', lift, true);
  rest.forEach((type) => target.addEventListener(type, stop, true));
  return () => {
    target.removeEventListener('pointerdown', press, true);
    target.removeEventListener('pointerup', lift, true);
    rest.forEach((type) => target.removeEventListener(type, stop, true));
  };
}

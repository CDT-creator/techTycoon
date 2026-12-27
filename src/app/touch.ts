/**
 * The last touch, by finger or mouse. Whatever one touch does to a dial is one step for undo, and
 * what takes long to draw waits until it is over.
 */
export interface Touch {
  began: number;
  /** Infinity while it lasts. */
  ended: number;
}

export const touch: Touch = { began: 0, ended: 0 };

// Tests of plain logic run without a page.
if (typeof document !== 'undefined') {
  const down = new Set<number>();
  const listen = (
    type: 'pointerdown' | 'pointerup' | 'pointercancel',
    run: (e: PointerEvent) => void,
  ) =>
    // Before anything on the page hears of it, so that the first change already counts.
    document.addEventListener(type, run, { capture: true, passive: true });
  const lift = (e: PointerEvent) => {
    down.delete(e.pointerId);
    if (!down.size) touch.ended = Date.now();
  };
  listen('pointerdown', (e) => {
    // The first finger. One that left the window without a word does not count any more.
    if (e.isPrimary) {
      down.clear();
      touch.began = Date.now();
      touch.ended = Infinity;
    }
    down.add(e.pointerId);
  });
  listen('pointerup', lift);
  listen('pointercancel', lift);
}

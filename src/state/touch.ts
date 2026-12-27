/** The last touch, by finger or mouse. Whatever one touch does to a slider is one step for undo. */
export interface Touch {
  began: number;
  /** Infinity while it lasts. */
  ended: number;
}

/** Follows the fingers on the page. */
export function watchTouch(): Touch {
  const touch: Touch = { began: 0, ended: 0 };
  const down = new Set<number>();
  const on = (
    type: 'pointerdown' | 'pointerup' | 'pointercancel',
    run: (e: PointerEvent) => void,
  ) =>
    // Before anything on the page hears of it, so that the first change already counts.
    document.addEventListener(type, run, { capture: true, passive: true });
  const lift = (e: PointerEvent) => {
    down.delete(e.pointerId);
    if (!down.size) touch.ended = Date.now();
  };
  on('pointerdown', (e) => {
    // The first finger. One that left the window without a word does not count any more.
    if (e.isPrimary) {
      down.clear();
      touch.began = Date.now();
      touch.ended = Infinity;
    }
    down.add(e.pointerId);
  });
  on('pointerup', lift);
  on('pointercancel', lift);
  return touch;
}

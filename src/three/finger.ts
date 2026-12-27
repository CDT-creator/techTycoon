/** The last touch, by finger or mouse: its number, and whether it is still going on. */
export const finger = { touch: 0, down: false };

if (typeof document !== 'undefined') {
  const listen = (type: 'pointerdown' | 'pointerup' | 'pointercancel', run: () => void) =>
    // Before anything on the page hears of it, so that the first change already counts.
    document.addEventListener(type, run, { capture: true, passive: true });
  const lift = () => {
    finger.down = false;
  };
  listen('pointerdown', () => {
    finger.touch++;
    finger.down = true;
  });
  listen('pointerup', lift);
  listen('pointercancel', lift);
}

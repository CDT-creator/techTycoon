/**
 * For a button that acts while it is still held: the finger lies there when the next screen comes up. Lifting it
 * counts as a click on whatever is under it by then, and that was meant for nobody. How long after the finger that
 * click comes is up to the browser, so it is waited for until the next touch begins.
 */
export function swallowLift() {
  const lifted = new AbortController();
  const { signal } = lifted;
  const swallow = (e: MouseEvent) => {
    // A key that presses a button clicks as well, without a finger.
    if (e.detail === 0) return;
    e.stopPropagation();
    e.preventDefault();
    lifted.abort();
  };
  addEventListener('click', swallow, { capture: true, signal });
  addEventListener('pointerdown', () => lifted.abort(), { capture: true, signal });
}

/** Milliseconds between two looks at whether the finger is still there. */
const LOOK = 50;

/**
 * Calls back once something has been held for so long. Returns how to let go of it.
 *
 * It is counted in short steps, and not by one timer. A page that is busy for half a second hears of a lift only
 * afterwards, and by then a single timer has run out and taken a short touch for a long one. Here such a pause counts
 * as one step, and the lift is heard before the next.
 */
export function whileHeld(milliseconds: number, done: () => void): () => void {
  let left = milliseconds;
  let timer = 0;
  const look = () => {
    left -= LOOK;
    if (left <= 0) done();
    else timer = window.setTimeout(look, Math.min(LOOK, left));
  };
  timer = window.setTimeout(look, LOOK);
  return () => clearTimeout(timer);
}

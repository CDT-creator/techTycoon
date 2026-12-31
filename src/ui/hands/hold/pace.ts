/** Milliseconds before its time at which a picture may be drawn: half a refresh of the player's own screen. */
const EARLY = 4;
/** Seconds that a picture stands for at most, after the page has been busy with something else. */
const LONGEST = 0.12;

/**
 * When the held phone draws its next picture, and how much time each one stands for. The two are counted apart: the
 * time by the clock, so that every moment passes once, and the pictures by their own beat, so that the player's
 * screen may be of any speed.
 */
export class Pace {
  /** Up to when time has passed on the phone. */
  private last = 0;
  /** When the next picture is due. */
  private due = 0;

  begin(now: number) {
    this.last = this.due = now;
  }
  /** Seconds since the last picture, or null while it is too early for another. `each` is what one takes. */
  next(now: number, each: number): number | null {
    if (now < this.due - EARLY) return null;
    const gone = (now - this.last) / 1000;
    this.last = now;
    // Far behind, the beat begins anew instead of hurrying after the clock.
    this.due = now - this.due > 4 * each ? now + each : this.due + each;
    return Math.min(LONGEST, gone);
  }
}

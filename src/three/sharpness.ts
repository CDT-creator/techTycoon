/** Pictures that are timed together. The one in the middle speaks for them. */
const ROUND = 40;
/** Milliseconds: slower than this is a stutter, quicker is as good as a 60 Hz screen shows. */
const SLOW = 25;
const QUICK = 17.6;
/** Quick rounds in a row before more is asked of the device, and the least time between tries. */
const SURE = 5;
const PATIENCE = 60_000;
const STEP = 0.25;

/**
 * How many pixels to draw for each one on the screen. Fewer as soon as turning the
 * product stutters, for example on a warm phone, and slowly more again once it runs
 * well. Each time that turns out to have been too much, the next try waits longer.
 */
export class Sharpness {
  private times: number[] = [];
  private quick = 0;
  private wait = PATIENCE;
  private changed = 0;

  constructor(
    public ratio: number,
    private readonly most = ratio,
  ) {}

  /** Tell how long a picture took, and when. True when the ratio has changed. */
  timed(ms: number, now: number): boolean {
    this.times.push(ms);
    if (this.times.length < ROUND) return false;
    const typical = this.times.sort((a, b) => a - b)[ROUND / 2]!;
    this.times = [];
    this.quick = typical <= QUICK ? this.quick + 1 : 0;
    if (typical > SLOW && this.ratio > 1) {
      this.wait *= this.changed ? 2 : 1;
      return this.set(Math.max(1, this.ratio - STEP), now);
    }
    if (this.quick < SURE || this.ratio >= this.most || now - this.changed < this.wait)
      return false;
    return this.set(Math.min(this.most, this.ratio + STEP), now);
  }

  private set(ratio: number, now: number): boolean {
    this.ratio = ratio;
    this.changed = now;
    this.quick = 0;
    return true;
  }
}

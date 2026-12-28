/**
 * A phone that is lifted out of the picture, let go, and bounces twice. Seconds from the moment it is let go, so before
 * that they are below zero, and centimetres above where it stands.
 */
const FROM = 24;
const GRAVITY = 190;
/** What is left of its speed after it has hit the stone. */
const BOUNCE = 0.3;
/** The moment it lands. */
export const LANDS = Math.sqrt((2 * FROM) / GRAVITY);

export interface Fall {
  up: number;
  /** Radians. */
  tilt: number;
  over: boolean;
}

/** Seconds that the lifting takes. */
export const LIFTS = 0.7;

export function fallAt(time: number): Fall {
  if (time < 0) {
    const share = Math.max(0, 1 + time / LIFTS);
    return { up: FROM * share * share * (3 - 2 * share), tilt: 0, over: false };
  }
  if (time < LANDS)
    return { up: FROM - (GRAVITY * time * time) / 2, tilt: 0.26 * (time / LANDS), over: false };
  let left = time - LANDS;
  let speed = GRAVITY * LANDS * BOUNCE;
  let tilt = 0.26;
  for (let bounce = 0; bounce < 3; bounce++) {
    const lasts = (2 * speed) / GRAVITY;
    if (left < lasts) {
      const share = left / lasts;
      // Each time it comes up it swings to the other side, a little less.
      return {
        up: speed * left - (GRAVITY * left * left) / 2,
        tilt: tilt * (1 - share) - tilt * 0.4 * share,
        over: false,
      };
    }
    left -= lasts;
    speed *= BOUNCE;
    tilt *= -0.4;
  }
  return { up: 0, tilt: 0, over: true };
}

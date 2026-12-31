/** What the player's own phone does under the hand, in milliseconds: on, off, on. */
const FEELS = {
  /** A key goes down, a letter is typed. */
  key: 8,
  /** Somebody rings. */
  ring: [380, 260, 380],
  /** Something has broken, or has only just not. */
  crash: [70, 40, 130],
  /** It has become too warm to ignore. */
  warm: [30, 60, 30, 60, 90],
} as const;

/** Lets the player's phone buzz, where it can and the browser may. Nothing depends on it. */
export function buzz(what: keyof typeof FEELS) {
  const feel = FEELS[what];
  // Browsers without it have no such function, and some only complain when they are asked.
  navigator.vibrate?.(typeof feel === 'number' ? feel : [...feel]);
}

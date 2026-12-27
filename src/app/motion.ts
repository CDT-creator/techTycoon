/** Whether the player has asked their device for less movement. */
export const calmMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

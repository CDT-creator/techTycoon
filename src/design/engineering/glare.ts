/** Light that falls on a phone on a beach at noon, in lux. */
export const FULL_SUN = 60000;

/** Reflections off the glass, as a share of the light that falls on it. */
const MIRROR: Record<string, number> = { clearCoat: 0.012, paperGlass: 0.024, sapphire: 0.075 };
/** Light that a panel sends back through its own picture, as a share of what falls on it. */
const LENT: Record<string, number> = { lcdDaylight: 0.12 };

/** A screen as an eye sees it: how bright it is, under which glass, and which panel. */
export interface Lit {
  nits: number;
  glass: string;
  panel: string;
}
export const glareOf = (lux: number, glass: string) => (lux * (MIRROR[glass] ?? 0.045)) / Math.PI;
/** As bright as white gets there. A daylight screen borrows from the sun. */
export const whiteOf = (lux: number, { nits, panel }: Omit<Lit, 'glass'>) =>
  nits + (lux * (LENT[panel] ?? 0)) / Math.PI;

/** What is left of a picture in the light of a place, worst first. */
export const SIGHTS = ['lost', 'hard', 'fair', 'easy'] as const;
export type Sight = (typeof SIGHTS)[number];

/** How many times brighter white is than the glare on the glass. */
export function contrastIn(lux: number, screen: Lit): number {
  const glare = glareOf(lux, screen.glass);
  return (whiteOf(lux, screen) + glare) / (glare + 0.5);
}
export function sightIn(lux: number, screen: Lit): Sight {
  const contrast = contrastIn(lux, screen);
  return contrast > 9 ? 'easy' : contrast > 3 ? 'fair' : contrast > 1.7 ? 'hard' : 'lost';
}

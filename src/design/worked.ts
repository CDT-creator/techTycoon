import { type Facts, figures, type Figures, measure } from './engineering';
import type { PhoneDesign } from './types';

/**
 * Figures and measurements of a design, worked out once however many places ask. Designs are
 * never changed in place, so an answer stays true for as long as somebody holds the design.
 */
const worked = new WeakMap<PhoneDesign, Figures>();
const measured = new WeakMap<PhoneDesign, Facts>();

export function figuresOf(design: PhoneDesign): Figures {
  let f = worked.get(design);
  if (!f) worked.set(design, (f = figures(design)));
  return f;
}

/** The plain measurements behind the figures. */
export function factsOf(design: PhoneDesign): Facts {
  let f = measured.get(design);
  if (!f) measured.set(design, (f = measure(design)));
  return f;
}

/** What stops a phone from being built, if anything does. */
export const stopsOf = (design: PhoneDesign) =>
  figuresOf(design).problems.filter((p) => p.level === 'stop');

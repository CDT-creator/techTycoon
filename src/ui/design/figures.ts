import { type Facts, figures, type Figures, measure } from '../../design/engineering';
import type { PhoneDesign } from '../../design/types';

const worked = new WeakMap<PhoneDesign, Figures>();
const measured = new WeakMap<PhoneDesign, Facts>();

/** The figures of a design, worked out once however many places ask. */
export function figuresOf(design: PhoneDesign): Figures {
  let f = worked.get(design);
  if (!f) worked.set(design, (f = figures(design)));
  return f;
}

/** The plain measurements behind the figures, also worked out once. */
export function factsOf(design: PhoneDesign): Facts {
  let f = measured.get(design);
  if (!f) measured.set(design, (f = measure(design)));
  return f;
}

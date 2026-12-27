import type { FrontButton, PhoneDesign } from '../../../design/types';
import { figuresOf } from '../../design/figures';
import { patch } from '../../design/panel';

/** What engineering calls a border and a button that do not suit each other. */
const BORDER = ['The front button does not fit', 'The lower border stands out'];

/** A button needs its border and a border needs its button, so engineering moves one with the other. */
export function withButton(design: PhoneDesign, button: FrontButton): PhoneDesign {
  const next = patch('front', { button })(design);
  const { fix } = figuresOf(next).problems.find((p) => BORDER.includes(p.title)) ?? {};
  return fix ? fix.apply(next) : next;
}

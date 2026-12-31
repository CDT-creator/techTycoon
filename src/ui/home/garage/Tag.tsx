import type { Business } from '../../../business';
import type { PhoneDesign } from '../../../design/types';
import { isLit } from './goingOn';
import { shownAs, stateOf, storyOf } from './words';

interface TagProps {
  design: PhoneDesign;
  business: Business;
  /** For the shelf, where there is only room for a word. */
  small?: boolean;
}

/** A paper label with what a phone is called and what it is to the company. A concept has a blue one. */
export function Tag({ design, business, small }: TagProps) {
  const lit = isLit(design, business);
  return (
    <span
      className="garage-tag"
      data-small={small || undefined}
      data-standing={shownAs(design, business)}
      data-lit={lit || undefined}
    >
      <b dir="auto">{design.name}</b>
      <span className="figure">
        {small && lit ? 'can be built' : (small ? stateOf : storyOf)(design, business)}
      </span>
    </span>
  );
}

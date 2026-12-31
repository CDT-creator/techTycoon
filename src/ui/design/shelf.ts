import { type Business, isConcept, shelvesToday } from '../../business';
import type { Shelves } from '../../design/days';
import { starters } from '../../design/presets';
import type { PhoneDesign } from '../../design/types';
import { buildable, movedTo } from '../home/start/choice';

/**
 * The shelves that an ordinary phone may never leave: those of today. Null for a concept, which has every year open
 * to it, and where there is no company with a calendar.
 */
export const shelvesOf = (design: PhoneDesign, business?: Business): Shelves | null =>
  business && !isConcept(design, business) ? shelvesToday(business) : null;

/** The ready-made phones a phone can start from. For an ordinary one those that could be built today, as of today. */
export function readyFor(design: PhoneDesign, business?: Business): readonly PhoneDesign[] {
  const today = shelvesOf(design, business);
  return today ? buildable(starters, business!).map((d) => movedTo(d, today)) : starters;
}

import { catalog, choices } from '../../../design/catalog';
import { type Arriving, isOut, type Shelves } from '../../../design/days';
import type { PhoneDesign } from '../../../design/types';

type Offer = Arriving & { id: string };

/** What a phone can have: whatever is on its shelves, and what is in it already. */
export const offered = <T extends Offer>(list: readonly T[], shelves: Shelves, inUse: string) =>
  list.filter((o) => isOut(o, shelves) || o.id === inUse);

/** One answer is no question. A page with nothing else on it is left out until there is more. */
export const hasChoice = (list: readonly Offer[], shelves: Shelves, inUse: string) =>
  offered(list, shelves, inUse).length > 1;

/** Whether anybody prints more on a back than one clean colour. */
export const hasPatterns = (design: PhoneDesign) =>
  hasChoice(choices.pattern, design, design.back.pattern);

/** Whether anybody sells this phone a pad to lie on. */
export const mayGoWithoutCable = (design: PhoneDesign) =>
  design.inside.wireless > 0 || catalog.wireless.some((a) => a.value > 0 && isOut(a, design));

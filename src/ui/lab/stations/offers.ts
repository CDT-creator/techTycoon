import { catalog } from '../../../design/catalog';
import type { PhoneDesign } from '../../../design/types';
import type { Dated } from '../station';

/** What a phone can have: whatever its year sells, and what is in it already. */
export const offered = <T extends Dated>(list: readonly T[], year: number, inUse: string): T[] =>
  list.filter((o) => o.year <= year || o.id === inUse);

/** One answer is no question. A page with nothing else on it is left out for that year. */
export const hasChoice = (list: readonly Dated[], year: number, inUse: string) =>
  offered(list, year, inUse).length > 1;

/** Whether anybody sells this phone a pad to lie on. */
export const mayGoWithoutCable = ({ year, inside }: PhoneDesign) =>
  inside.wireless > 0 || catalog.wireless.some((a) => a.value > 0 && a.year <= year);

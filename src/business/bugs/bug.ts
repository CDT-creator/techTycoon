import type { Facts } from '../../design/engineering';
import type { StationId } from '../../design/stations';

/** 1 is a nuisance, 2 makes people call a shop, 3 is what a reviewer leads with. */
export type Grave = 1 | 2 | 3;

/**
 * One row for each bug that a phone can have: an id for ever, because saves hold it, the bench and
 * page it belongs to, how bad it is, a name short enough for a tag, a sentence, and which phones
 * can have it. Without that last one every phone can.
 */
export type BugRow = [
  id: string,
  place: `${StationId}/${string}`,
  grave: Grave,
  name: string,
  text: string | ((f: Facts) => string),
  when?: (f: Facts) => boolean,
];

/** A bug as it is in one phone, in words. */
export interface Bug {
  id: string;
  name: string;
  text: string;
  grave: Grave;
  bench: StationId;
  page: string;
  /** Whether it comes with something this phone need not have had. */
  own: boolean;
}

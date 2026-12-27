import { catalog } from '../../design/catalog';
import type { Hex } from '../../design/types';

/** Small helpers for writing recap notes and captions. */

export { article as withArticle, inline, listed } from '../../design/engineering';

/** "Painted the back of Model One navy", or that a colour was mixed when it has no name. */
export function paintNote(what: string, phone: string, hex: Hex): string {
  const known = catalog.colours.find((c) => c.hex === hex.toLowerCase());
  return known
    ? `Painted the ${what} of ${phone} ${known.name.toLowerCase()}`
    : `Mixed a colour of your own for the ${what} of ${phone}`;
}

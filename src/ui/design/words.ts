import { catalog } from '../../design/catalog';
import type { Hex } from '../../design/types';

/** Small helpers for writing recap notes and captions. */

/** A catalogue name in the middle of a sentence: "Frosted glass" but "PVC". */
export const inline = (name: string) =>
  /^[A-Z][A-Z0-9]/.test(name) ? name : name[0]!.toLowerCase() + name.slice(1);

export const withArticle = (noun: string) => `${/^[aeiou]/i.test(noun) ? 'an' : 'a'} ${noun}`;

/** "Painted the back of Model One navy", or that a colour was mixed when it has no name. */
export function paintNote(what: string, phone: string, hex: Hex): string {
  const known = catalog.colours.find((c) => c.hex === hex.toLowerCase());
  return known
    ? `Painted the ${what} of ${phone} ${known.name.toLowerCase()}`
    : `Mixed a colour of your own for the ${what} of ${phone}`;
}

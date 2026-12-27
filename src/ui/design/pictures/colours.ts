import { catalog } from '../../../design/catalog';
import type { NamedColour } from '../../../design/catalog/types';
import type { Hex, PhoneDesign } from '../../../design/types';

const palette = new Map(catalog.colours.map((c) => [c.name, c]));
/** A few colours that suit a part, led by the ones already on the phone. */
export function coloursFor(
  { back, frame }: Pick<PhoneDesign, 'back' | 'frame'>,
  names: string[],
): NamedColour[] {
  const own: NamedColour[] = [
    { name: 'Same as the back', hex: back.colour },
    { name: 'Same as the frame', hex: frame.colour },
  ];
  const seen = new Set<Hex>();
  return [...own, ...names.map((n) => palette.get(n)!)].filter(
    ({ hex }) => !seen.has(hex) && seen.add(hex),
  );
}

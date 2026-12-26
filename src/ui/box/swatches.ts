import { catalog } from '../../design/catalog';
import type { NamedColour } from '../../design/catalog/types';
import type { Company, PhoneDesign } from '../../design/types';

const named = (names: string[]): NamedColour[] =>
  names.flatMap((name) => catalog.colours.find((c) => c.name === name) ?? []);

/** Colours that print well on large areas of card. */
// prettier-ignore
const CARD = named([
  'Pure white', 'Paper white', 'Chalk', 'Linen', 'Pebble', 'Slate', 'Charcoal', 'Ink',
  'Butter', 'Lemon', 'Sunflower', 'Tangerine', 'Poppy', 'Cherry', 'Blush', 'Bubblegum',
  'Raspberry', 'Lavender', 'Iris', 'Aubergine', 'Ice', 'Sky', 'Cobalt', 'Navy',
  'Mint', 'Lagoon', 'Petrol', 'Pistachio', 'Emerald', 'Bottle green', 'Saddle', 'Espresso',
]);
/** Colours for lettering, foil and ribbons. */
// prettier-ignore
const INK = named([
  'Ink', 'Pure white', 'Paper white', 'Zinc', 'Silver', 'Gold', 'Champagne', 'Rose gold',
  'Copper', 'Lemon', 'Tangerine', 'Poppy', 'Raspberry', 'Bubblegum', 'Wisteria', 'Iris',
  'Cobalt', 'Navy', 'Sky', 'Seafoam', 'Teal', 'Emerald', 'Bottle green', 'Lime',
]);

/** The phone's own colours come first, then the company's, then a good general range. */
export function swatches(
  range: 'card' | 'ink',
  d: Pick<PhoneDesign, 'back' | 'frame'>,
  company: Company | null,
): NamedColour[] {
  const own: NamedColour[] = [
    { name: 'As the back of the phone', hex: d.back.colour },
    { name: 'As the frame', hex: d.frame.colour },
    ...(company ? [{ name: `${company.name} colour`, hex: company.colour }] : []),
  ];
  const seen = new Set<string>();
  return [...own, ...(range === 'card' ? CARD : INK)].filter(
    ({ hex }) => !seen.has(hex) && seen.add(hex),
  );
}

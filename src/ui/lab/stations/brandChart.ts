import type { NamedColour } from '../../../design/catalog/types';
import type { Hex } from '../../../design/types';
import { hexToHsv } from '../../kit/colour';

/** Rows of the chart. Column after column, so a chart that is not quite full ends in a short one. */
export const ROWS = 9;

/** Perceived lightness, near enough for putting pale above dark. */
export const lightOf = (hex: Hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return 0.3 * r! + 0.59 * g! + 0.11 * b!;
};
// Pinks have hues just under 360 and belong at the end, so red starts a little early.
const hueOf = (hex: Hex) => (hexToHsv(hex).h + 12) % 360;

/**
 * Every named colour laid out like a paint shop's card: greys in the first column, then
 * round the rainbow from red to pink, each column running from pale to dark.
 */
export function chartOf(colours: readonly NamedColour[]): NamedColour[] {
  const plainFirst = colours.toSorted((a, b) => hexToHsv(a.hex).s - hexToHsv(b.hex).s);
  const greys = plainFirst.slice(0, ROWS);
  const rest = plainFirst.slice(ROWS).sort((a, b) => hueOf(a.hex) - hueOf(b.hex));
  const columns = [greys];
  for (let i = 0; i < rest.length; i += ROWS) columns.push(rest.slice(i, i + ROWS));
  return columns.flatMap((c) => c.sort((a, b) => lightOf(b.hex) - lightOf(a.hex)));
}

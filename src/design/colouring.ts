import type { Material } from './catalog/types';
import type { Hex } from './types';

const channels = (hex: Hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** How far apart two colours are: 0 for the same, about 440 for black and white. */
export function distance(a: Hex, b: Hex): number {
  const [p, q] = [channels(a), channels(b)];
  return Math.hypot(...p.map((v, i) => v - q[i]!));
}

/** Materials that come in the colour nature gave them. Dyeing them is a choice, not the default. */
const NATURAL =
  /^(walnut|birch|bamboo|cork|slate|steel|brass|copper|goldPlated|titanium|titaniumClad)$/;
/** These come in a few colours of their own. Everything else is painted, dyed or anodised in any. */
const comesInAFew = ({ id, look }: Material) =>
  id === 'glassyMetal' || look === 'leather' || look === 'carbon';

/** The colour a material starts in on a phone that wore another one: that one, if it can. */
export function colourIn(material: Material, worn: Hex): Hex {
  const { id, colours } = material;
  if (colours.includes(worn)) return worn;
  if (NATURAL.test(id)) return colours[0]!;
  if (!comesInAFew(material)) return worn;
  return colours.reduce((a, b) => (distance(b, worn) < distance(a, worn) ? b : a));
}

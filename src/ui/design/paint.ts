import { catalog, pick } from '../../design/catalog';
import type { Material, NamedColour } from '../../design/catalog/types';
import type { Hex, PhoneDesign } from '../../design/types';
import { hexToHsv, hsvToHex } from '../kit/colour';

/** Changes to what the phone is made of and painted with, as pure functions. */
export type Part = 'frame' | 'back';
type Change = (d: PhoneDesign) => PhoneDesign;

export const materialsOf = (part: Part): Material[] =>
  part === 'back' ? catalog.backs : catalog.frames;

const channels = (hex: Hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** How far apart two colours are: 0 for the same, about 440 for black and white. */
export function distance(a: Hex, b: Hex): number {
  const [p, q] = [channels(a), channels(b)];
  return Math.hypot(...p.map((v, i) => v - q[i]!));
}

/** So close that the player will think of them as one colour. */
const alike = (a: Hex, b: Hex) => distance(a, b) < 36;

/** Materials that come in the colour nature gave them. Dyeing them is a choice, not the default. */
const NATURAL = /^(walnut|birch|bamboo|cork|slate|brass|copper|goldPlated|titanium|titaniumClad)$/;

/**
 * Paints a part. The camera plate goes with the back, and the keys and lens
 * rings with the frame, for as long as they were the same colour.
 */
export const paint =
  (part: Part, colour: Hex): Change =>
  (d) => {
    const was = d[part].colour;
    const follow = (c: Hex) => (alike(c, was) ? colour : c);
    const { camera, details } = d;
    const next = { ...d, [part]: { ...d[part], colour } };
    if (part === 'back') return { ...next, camera: { ...camera, colour: follow(camera.colour) } };
    return {
      ...next,
      camera: { ...camera, ring: follow(camera.ring) },
      details: { ...details, keyColour: follow(details.keyColour) },
    };
  };

/** Swaps the material. The finish stays if the new one can take it, and the colour if it suits. */
export const remake =
  (part: Part, id: string): Change =>
  (d) => {
    const material = pick(materialsOf(part), id);
    const { finish, colour } = d[part];
    const suits = material.colours;
    const nearest = [...suits].sort((a, b) => distance(a, colour) - distance(b, colour))[0]!;
    const next = {
      ...d,
      [part]: {
        ...d[part],
        material: material.id,
        finish: material.finishes.includes(finish) ? finish : material.finishes[0]!,
      },
    };
    const to = NATURAL.test(material.id) ? suits[0]! : nearest;
    return suits.includes(colour) ? next : paint(part, to)(next);
  };

/** Colours as named swatches: the ones that suit first, then the one in use if it is another. */
export function named(suits: readonly Hex[], inUse: Hex): NamedColour[] {
  const find = (hex: Hex) => catalog.colours.find((c) => c.hex === hex);
  return [...new Set([...suits, inUse])].map(find).filter((c) => c !== undefined);
}

const lightness = (hex: Hex) => {
  const c = channels(hex);
  return (Math.max(...c) + Math.min(...c)) / 510;
};

/** What a material is shown in on its card: natural if it has a natural colour, else a lively one. */
export function showColour(material: Material): Hex {
  if (material.look === 'metal' || material.look === 'wood') return material.colours[0]!;
  const clear = material.colours.find((c) => lightness(c) > 0.2 && lightness(c) < 0.82);
  return clear ?? material.colours[0]!;
}

const FAMILIES: Record<Material['look'], string> = {
  plastic: 'Plastic',
  rubber: 'Plastic',
  glass: 'Glass',
  metal: 'Metal',
  ceramic: 'Ceramic and stone',
  leather: 'Leather',
  wood: 'Wood',
  carbon: 'Woven and carbon',
  fabric: 'Fabric',
};
/** The heading a material is listed under. */
export const familyOf = (material: Material) => FAMILIES[material.look];

/** Colours from the chart that sit well beside one: lighter, darker, neighbours and an opposite. */
export function partners(colour: Hex): Hex[] {
  const { h, s, v } = hexToHsv(colour);
  const from = (dh: number, ds: number, dv: number) =>
    hsvToHex({ h: (h + dh + 360) % 360, s: within(s + ds), v: within(v + dv) });
  const wanted: Hex[] = [
    from(0, -0.4, 0.35),
    from(0, 0.1, -0.35),
    from(35, 0, 0),
    from(-35, 0, 0),
    from(180, 0, 0.1),
    from(150, -0.35, 0.3),
    '#f4f2ee',
    '#17181a',
    '#d6ae5e',
  ];
  const nearest = (hex: Hex) =>
    catalog.colours.reduce((a, b) => (distance(b.hex, hex) < distance(a.hex, hex) ? b : a)).hex;
  return [...new Set(wanted.map(nearest))].filter((c) => distance(c, colour) > 60);
}
const within = (n: number) => Math.min(1, Math.max(0, n));

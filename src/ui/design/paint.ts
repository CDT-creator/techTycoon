import { catalog, pick } from '../../design/catalog';
import type { Material, NamedColour } from '../../design/catalog/types';
import { colourIn, distance } from '../../design/colouring';
import type { Hex, PhoneDesign } from '../../design/types';
import { hexToHsv, hsvToHex } from '../kit/colour';

export { distance };

/** Changes to what the phone is made of and painted with, as pure functions. */
export type Part = 'frame' | 'back';
type Change = (d: PhoneDesign) => PhoneDesign;

export const materialsOf = (part: Part): Material[] =>
  part === 'back' ? catalog.backs : catalog.frames;

/** So close that the player will think of them as one colour. */
const alike = (a: Hex, b: Hex) => distance(a, b) < 36;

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

/**
 * Swaps the material. The finish and the colour stay if the new one can take them.
 * What it is made of already is left alone, with whatever paint it was given.
 */
export const remake =
  (part: Part, id: string): Change =>
  (d) => {
    const material = pick(materialsOf(part), id);
    const { finish, colour } = d[part];
    const kept = material.finishes.includes(finish);
    if (kept && material.id === d[part].material) return d;
    const next = {
      ...d,
      [part]: {
        ...d[part],
        material: material.id,
        finish: kept ? finish : material.finishes[0]!,
      },
    };
    const wears = colourIn(material, colour);
    return wears === colour ? next : paint(part, wears)(next);
  };

/** Colours as named swatches: the ones that suit first, then the one in use if it is another. */
export function named(suits: readonly Hex[], inUse: Hex): NamedColour[] {
  const find = (hex: Hex) => catalog.colours.find((c) => c.hex === hex);
  return [...new Set([...suits, inUse])].map(find).filter((c) => c !== undefined);
}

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

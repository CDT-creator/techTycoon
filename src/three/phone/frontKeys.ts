import { type BufferGeometry, Color } from 'three';
import type { FrontKey } from '../../design/layout';
import type { Hex, PhoneDesign } from '../../design/types';
import { box, circle, dish, dome, loft, moved, type Opening, part, shaft } from './camera';
import { KEY_RAISE, LETTER_RAISE } from './keyPrint';

/** The keys and buttons on the front, each built round its own middle. */

/** Lighter or darker than the front by a share, whichever can be seen on it. */
type Shade = (amount: number) => Color;

/** Everything that stands out of the front for one key. Touch keys are only printed. */
export function frontKey(
  k: FrontKey,
  z: number,
  design: PhoneDesign,
  colour: Color,
  dark: boolean,
): BufferGeometry[] {
  const shade: Shade = (amount) =>
    colour.clone().lerp(new Color(dark ? 0x000000 : 0xffffff), amount);
  if (k.kind.startsWith('touch')) return [];
  const pieces =
    k.kind === 'home'
      ? homeButton(k, design, shade)
      : k.kind === 'ball'
        ? trackball(k, design.frame.colour)
        : k.kind === 'arrows'
          ? arrowRing(k, design.frame.colour, shade)
          : k.kind === 'letter'
            ? letterKey(k, shade)
            : flatKey(k, design.frame.colour, shade);
  return pieces.map((g) => moved(g, k.x, k.y, z));
}

function homeButton(k: FrontKey, design: PhoneDesign, shade: Shade) {
  const reads = design.inside.unlock === 'home';
  const ring: Hex | Color = reads ? design.frame.colour : shade(0.22);
  return dish(k.width / 2, 0, ring, shade(0.05), reads);
}

function trackball(k: FrontKey, metal: Hex) {
  const r = k.width / 2;
  const well = r * 0.74;
  const hole: Opening = {
    x: 0,
    y: 0,
    width: 2 * well,
    height: 2 * well,
    radius: well,
    level: 0.03,
    depth: 1,
  };
  const rim = loft(circle(r, 48), [
    { inset: 0, z: -0.1 },
    { inset: 0.18, z: 0.3 },
    { inset: r * 0.16, z: 0.34 },
    { inset: r - well, z: 0.02 },
  ]);
  return [
    part(rim, { colour: metal, rough: 0.2, metal: 1 }),
    ...shaft(circle(well, 40), 1, { colour: 0x1a1a1d, rough: 0.5, light: 0.6 }, hole),
    part(dome(well * 0.86, well * 0.62, 0.05 + well * 0.62, 40), { colour: 0xf3f3f6, rough: 0.16 }),
  ];
}

const seamAround = (ring: ReturnType<typeof box>, width = 0.16) =>
  part(
    loft(
      ring,
      [
        { inset: -width, z: 0 },
        { inset: 0.05, z: 0 },
      ],
      { bend: () => 0.015 },
    ),
    { colour: 0x050506, rough: 0.8, light: 0.5 },
  );

/** A ring that rocks four ways round a key of bare metal. */
function arrowRing(k: FrontKey, metal: Hex, shade: Shade) {
  const r = k.width / 2;
  const inner = r * 0.44;
  const rocker = loft(circle(r, 64), [
    { inset: 0, z: -0.2 },
    { inset: 0, z: 0.34 },
    { inset: 0.14, z: 0.52 },
    { inset: 0.45, z: 0.6 },
    { inset: (r - inner) * 0.72, z: 0.5 },
    { inset: r - inner - 0.18, z: 0.24 },
  ]);
  const middle = loft(
    circle(inner, 40),
    [
      { inset: 0, z: 0 },
      { inset: 0, z: 0.4 },
      { inset: 0.12, z: 0.56 },
      { inset: 0.4, z: 0.6 },
    ],
    { cap: true },
  );
  return [
    seamAround(circle(r, 64)),
    part(rocker, { colour: shade(0.12), rough: 0.26 }),
    seamAround(circle(inner, 40), 0.2),
    part(middle, { colour: metal, rough: 0.18, metal: 1 }),
  ];
}

/** Small and rounded over. There are thirty of them, so each has only the faces that are seen. */
function letterKey(k: FrontKey, shade: Shade) {
  const cap = loft(
    box(k.width, k.height, k.radius, 3),
    [
      { inset: 0, z: 0 },
      { inset: 0.04, z: LETTER_RAISE - 0.26 },
      { inset: 0.42, z: LETTER_RAISE },
    ],
    { cap: true },
  );
  return [part(cap, { colour: shade(0.14), rough: 0.3 })];
}

function flatKey(k: FrontKey, metal: Hex, shade: Shade) {
  const pill = k.kind === 'pill';
  const ring = box(k.width, k.height, k.radius, 8);
  // A home button sits inside its metal rim; the other keys go right to their edge.
  const from = pill ? 0.42 : 0;
  const cap = loft(
    ring,
    [
      { inset: from, z: -0.2 },
      { inset: from, z: KEY_RAISE - 0.28 },
      { inset: from + 0.12, z: KEY_RAISE - 0.08 },
      { inset: from + 0.42, z: KEY_RAISE },
    ],
    { cap: true },
  );
  const pieces = [seamAround(ring), part(cap, { colour: shade(pill ? 0.06 : 0.12), rough: 0.22 })];
  if (pill) {
    const rim = loft(ring, [
      { inset: 0, z: 0 },
      { inset: 0, z: 0.16, sharp: true },
      { inset: 0.26, z: 0.38, sharp: true },
      { inset: 0.44, z: 0.3 },
    ]);
    pieces.push(part(rim, { colour: metal, rough: 0.16, metal: 1 }));
  }
  return pieces;
}

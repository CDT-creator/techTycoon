import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  type ColorRepresentation,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  SRGBColorSpace,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { catalog, pick } from '../../design/catalog';
import type { Lens } from '../../design/catalog/types';
import { type Box, cameraLayout, type LensSpot, type Mark, type Plate } from '../../design/layout';
import type { CameraHousing, Hex, PhoneDesign } from '../../design/types';
import { fontReady, loadFont } from '../logo';
import { outline, type OutlinePoint, type ProfilePoint } from '../solid';
import { grainFlat, type Look, materialFor, surface } from '../surface';
import { slidingCover, xenonFlash } from './cameraExtras';
import { type BodyShape, insetAt } from './shape';

// ---------------------------------------------------------------------------
// Parts: many small pieces drawn in one go
// ---------------------------------------------------------------------------

/** Colour and finish of a small piece. Stored in its points, so pieces can be merged. */
export interface PartLook {
  colour: ColorRepresentation;
  rough: number;
  /** 0 or 1. */
  metal?: number;
  /** How much of the room's light gets there: 0 to 1, more for something lit. */
  light?: number;
}
/**
 * A hole in a surface, facing +Z. The body has no real holes, so pieces inside
 * one are cut to its outline and drawn as if the surface were open. `level` is
 * just above the surface and everything inside must be below it.
 */
export interface Opening {
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
  /** Extra half width at the top edge, and as much less at the bottom. */
  taper?: number;
  level: number;
  /** How far down the deepest piece inside it goes. */
  depth: number;
}

/** Gives a piece its look. Pass the opening it sits in, if it is below the surface. */
export function part(g: BufferGeometry, look: PartLook, opening?: Opening): BufferGeometry {
  const count = g.getAttribute('position').count;
  const { r, g: green, b } = new Color(look.colour);
  const fill = (name: string, values: number[]) => {
    const size = values.length;
    const data = new Float32Array(count * size);
    for (let k = 0; k < size; k++) for (let i = k; i < data.length; i += size) data[i] = values[k]!;
    g.setAttribute(name, new BufferAttribute(data, size));
  };
  fill('color', [r, green, b]);
  fill('finish', [look.rough, look.metal ?? 0, look.light ?? 1]);
  const o = opening ?? { x: 0, y: 0, width: 0, height: 0, radius: 0, level: 0, depth: 1 };
  fill('hole', [o.x, o.y, o.width / 2, o.height / 2]);
  // Pieces keep their order by depth, squeezed into the sliver between the
  // opening and the real surface under it.
  fill('rim', [o.radius, o.taper ?? 0, o.level, Math.min(0.03, (0.7 * o.level) / o.depth)]);
  g.deleteAttribute('uv');
  return g;
}

/** Fades a piece from one colour to another by a value worked out for each point. */
export function fade(
  g: BufferGeometry,
  to: ColorRepresentation,
  amount: (x: number, y: number, z: number) => number,
): BufferGeometry {
  const at = g.getAttribute('position');
  const colour = g.getAttribute('color');
  const end = new Color(to);
  const c = new Color();
  for (let i = 0; i < at.count; i++) {
    c.fromBufferAttribute(colour as BufferAttribute, i);
    c.lerp(end, Math.min(1, Math.max(0, amount(at.getX(i), at.getY(i), at.getZ(i)))));
    colour.setXYZ(i, c.r, c.g, c.b);
  }
  return g;
}

/** Teaches a material to read `part` attributes and to look into openings. */
function readParts<T extends MeshStandardMaterial>(material: T): T {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
        attribute vec3 finish;
        attribute vec4 hole;
        attribute vec4 rim;
        varying vec3 vFinish;
        varying vec4 vHole;
        varying vec3 vRim;
        varying vec3 vAt;
        varying vec3 vEye;`,
      )
      .replace(
        '#include <project_vertex>',
        /* glsl */ `#include <project_vertex>
        vFinish = finish;
        vHole = hole;
        vRim = rim.xyz;
        vAt = position;
        mat3 turn = mat3(modelViewMatrix);
        vEye = -(transpose(turn) * modelViewMatrix[3].xyz) / dot(turn[0], turn[0]);
        if (hole.z > 0.0) {
          if (vEye.z <= rim.z) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          else {
            // Sort by where the line of sight goes through the opening, so the
            // solid surface behind it does not cover what is inside.
            vec3 through = mix(vEye, position, (rim.z - vEye.z) / (position.z - vEye.z));
            vec4 seen = projectionMatrix * modelViewMatrix * vec4(through, 1.0);
            gl_Position.z = mix(seen.z / seen.w, gl_Position.z / gl_Position.w, rim.w) * gl_Position.w;
          }
        }`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
        varying vec3 vFinish;
        varying vec4 vHole;
        varying vec3 vRim;
        varying vec3 vAt;
        varying vec3 vEye;`,
      )
      .replace(
        '#include <clipping_planes_fragment>',
        /* glsl */ `#include <clipping_planes_fragment>
        if (vHole.z > 0.0) {
          vec2 off = mix(vEye.xy, vAt.xy, (vRim.z - vEye.z) / (vAt.z - vEye.z)) - vHole.xy;
          vec2 size = vHole.zw;
          size.x += vRim.y * off.y / size.y;
          vec2 q = abs(off) - size + vRim.x;
          if (length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) > vRim.x) discard;
        }`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vFinish.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vFinish.y;')
      .replace(
        '#include <aomap_fragment>',
        /* glsl */ `reflectedLight.indirectDiffuse *= vFinish.z;
        reflectedLight.indirectSpecular *= vFinish.z;`,
      );
  };
  return material;
}

/**
 * Shared by every phone. `userData.shared` asks whoever clears a model away to
 * leave these alone; disposing of them only costs a pause to build them again.
 */
export const solidParts = readParts(new MeshStandardMaterial({ vertexColors: true }));
/** Only the reflection is drawn, tinted like a lens coating, on top of what is behind. */
export const glassParts = readParts(
  new MeshStandardMaterial({
    vertexColors: true,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  }),
);
solidParts.userData.shared = true;
glassParts.userData.shared = true;

/** Joins pieces into one mesh. Returns null when there are none. */
export function assemble(pieces: BufferGeometry[], material: MeshStandardMaterial): Mesh | null {
  if (!pieces.length) return null;
  const merged = mergeGeometries(pieces);
  pieces.forEach((p) => p.dispose());
  return new Mesh(merged, material);
}

// ---------------------------------------------------------------------------
// Turned and milled shapes
// ---------------------------------------------------------------------------

/** The outline of a shape, moved in by a distance. Always the same number of points. */
export type Ring = (inset: number) => OutlinePoint[];

export const circle =
  (radius: number, segments = 64): Ring =>
  (inset) =>
    Array.from({ length: segments }, (_, i) => {
      const a = (i / segments) * Math.PI * 2;
      const nx = Math.cos(a);
      const ny = Math.sin(a);
      return { x: nx * (radius - inset), y: ny * (radius - inset), nx, ny };
    });

/** `taper` makes the top wider than the bottom, as on older plugs. */
export const box =
  (width: number, height: number, radius: number, steps = 5, taper = 0): Ring =>
  (inset) =>
    outline(width - 2 * inset, height - 2 * inset, Math.max(radius - inset, 0.01), 2, steps).map(
      (p) => ({
        ...p,
        x: p.x * (1 + (taper * p.y * 4) / (height * width)),
      }),
    );

/** A round part with fine grooves up the side, for grip. */
const knurled =
  (radius: number, teeth: number, depth: number): Ring =>
  (inset) =>
    Array.from({ length: teeth * 6 }, (_, i) => {
      const a = (i / (teeth * 6)) * Math.PI * 2;
      const wave = Math.cos(teeth * a);
      const r = radius - inset - depth * (0.5 - 0.5 * wave);
      const slope = (-0.5 * depth * teeth * Math.sin(teeth * a)) / r;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const len = Math.hypot(1, slope);
      return { x: c * r, y: s * r, nx: (c + slope * s) / len, ny: (s - slope * c) / len };
    });

interface LoftOptions {
  /** Close the end of the profile with a flat face. */
  cap?: boolean;
  /** Moves points in depth after the shading is worked out, to follow a curved surface. */
  bend?: (x: number, y: number, z: number) => number;
}

/** Sweeps a profile round an outline. The profile reads as in `solid`: outside first, then over the top and in. */
export function loft(
  ring: Ring,
  profile: ProfilePoint[],
  { cap, bend }: LoftOptions = {},
): BufferGeometry {
  const position: number[] = [];
  const normal: number[] = [];
  const index: number[] = [];
  // Neighbouring steps share their outline, so each is only worked out once.
  const rings = new Map<number, OutlinePoint[]>();
  const ringAt = (inset: number) => {
    let points = rings.get(inset);
    if (!points) rings.set(inset, (points = ring(inset)));
    return points;
  };
  const push = (p: ProfilePoint, out: number, up: number) => {
    const start = position.length / 3;
    for (const q of ringAt(p.inset)) {
      position.push(q.x, q.y, bend ? bend(q.x, q.y, p.z) : p.z);
      normal.push(q.nx * out, q.ny * out, up);
    }
    return start;
  };
  const slope = (i: number) => {
    const [a, b] = [profile[i]!, profile[i + 1]!];
    const len = Math.hypot(b.z - a.z, b.inset - a.inset) || 1;
    return { out: (b.z - a.z) / len, up: (b.inset - a.inset) / len };
  };
  let count = 0;
  for (let i = 0; i < profile.length - 1; i++) {
    const here = slope(i);
    const blend = (j: number, sharp?: boolean) => {
      if (sharp || j < 0 || j >= profile.length - 1) return here;
      const next = slope(j);
      const len = Math.hypot(here.out + next.out, here.up + next.up) || 1;
      return { out: (here.out + next.out) / len, up: (here.up + next.up) / len };
    };
    const a = blend(i - 1, profile[i]!.sharp);
    const b = blend(i + 1, profile[i + 1]!.sharp);
    const from = push(profile[i]!, a.out, a.up);
    const to = push(profile[i + 1]!, b.out, b.up);
    count = to - from;
    for (let k = 0; k < count; k++) {
      const n = (k + 1) % count;
      index.push(from + k, from + n, to + n, from + k, to + n, to + k);
    }
  }
  if (cap) {
    const end = profile[profile.length - 1]!;
    const middle = position.length / 3;
    const edge = ringAt(end.inset);
    const cx = edge.reduce((sum, p) => sum + p.x, 0) / edge.length;
    const cy = edge.reduce((sum, p) => sum + p.y, 0) / edge.length;
    position.push(cx, cy, bend ? bend(cx, cy, end.z) : end.z);
    normal.push(0, 0, 1);
    const start = push(end, 0, 1);
    for (let k = 0; k < edge.length; k++)
      index.push(middle, start + k, start + ((k + 1) % edge.length));
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new Float32BufferAttribute(normal, 3));
  g.setIndex(index);
  return g;
}

/** Part of a ball, facing +Z, from its rim up to the middle. */
export function dome(radius: number, rise: number, top: number, segments: number): BufferGeometry {
  const steps = 7;
  const ball = (radius * radius + rise * rise) / (2 * Math.abs(rise));
  const sign = Math.sign(rise);
  const profile = Array.from({ length: steps + 1 }, (_, i) => {
    const r = radius * Math.cos((i / steps) * (Math.PI / 2));
    const z = top - sign * (ball - Math.sqrt(Math.max(0, ball * ball - r * r)));
    return { inset: radius - Math.max(r, radius * 0.004), z };
  });
  return loft(circle(radius, segments), profile, { cap: true });
}

export const DARK: PartLook = { colour: 0x070708, rough: 0.7, light: 0.5 };

/** Walls and floor of a hole. The light runs out quickly on the way down. */
export function shaft(
  ring: Ring,
  depth: number,
  look: PartLook,
  hole: Opening,
  floor: PartLook = DARK,
): BufferGeometry[] {
  const dim = Math.min(depth, 0.9);
  const sides = part(
    loft(ring, [
      { inset: 0, z: 0 },
      { inset: 0, z: -dim },
      { inset: 0, z: -depth },
    ]),
    look,
    hole,
  );
  const base = part(
    loft(
      ring,
      [
        { inset: 0, z: -depth },
        { inset: 0.001, z: -depth },
      ],
      { cap: true },
    ),
    floor,
    hole,
  );
  return [fade(sides, 0x040405, (_x, _y, z) => (z < 0 ? 1 : 0.3)), base];
}

// ---------------------------------------------------------------------------
// Lenses
// ---------------------------------------------------------------------------

/** What light does on the way through each kind of lens, front to back. */
interface Optics {
  /** Coating on the front, middle and rear glass: at the centre, then at the rim. */
  coats: [centre: number, rim: number][];
  /** Width of the glass compared with the ring. */
  glass: number;
  /** How far the front glass bulges. */
  bulge: number;
  /** Size of the hole in the blades compared with the glass. */
  aperture: number;
}
const OPTICS: Record<Lens['type'], Optics> = {
  wide: {
    coats: [
      [0x6a5a94, 0x3f6aa8],
      [0x2f7f80, 0x35508c],
      [0xc08040, 0x8a3f62],
    ],
    glass: 0.6,
    bulge: 0.16,
    aperture: 0.5,
  },
  ultrawide: {
    coats: [
      [0x3d6c9c, 0x7a5aa8],
      [0x3a8a6c, 0x3a6c96],
      [0x94508c, 0x45569c],
    ],
    glass: 0.64,
    bulge: 0.3,
    aperture: 0.34,
  },
  tele: {
    coats: [
      [0x3f8464, 0x7a4c88],
      [0x8a4a6c, 0x475694],
      [0x3c7c90, 0x54467c],
    ],
    glass: 0.52,
    bulge: 0.1,
    aperture: 0.6,
  },
  periscope: {
    coats: [
      [0x566274, 0x4a5a78],
      [0xb08a5c, 0x5c5a94],
    ],
    glass: 0.56,
    bulge: 0.08,
    aperture: 0.6,
  },
  macro: {
    coats: [
      [0x9c6a44, 0x5f4c90],
      [0x40707f, 0x464a7c],
    ],
    glass: 0.44,
    bulge: 0.2,
    aperture: 0.4,
  },
  mono: {
    coats: [
      [0x6c7484, 0x868c9a],
      [0x565e6c, 0x4c5468],
      [0x747a86, 0x545b6a],
    ],
    glass: 0.58,
    bulge: 0.14,
    aperture: 0.5,
  },
  depth: {
    coats: [
      [0x74343e, 0x523a68],
      [0x5c2c36, 0x3a3658],
    ],
    glass: 0.46,
    bulge: 0.12,
    aperture: 0.45,
  },
};
/** Most light goes through. What little comes back is what gives the glass its colour. */
const COAT_LIGHT = [0.1, 0.11, 0.2];
const BLACK = 0x0b0b0d;

interface LensParts {
  solids: BufferGeometry[];
  glass: BufferGeometry[];
}

/** Coated glass one behind the other. This is what makes a lens look deep. */
function coatedGlass(
  o: Optics,
  r: number,
  top: number,
  hole: Opening,
  segments: number,
): BufferGeometry[] {
  const depths = [0, 0.34, 0.62].map((d) => d * r);
  const sizes = [1, 0.82, 0.66];
  return o.coats.map(([centre, rim], i) => {
    const radius = r * sizes[i]!;
    const rise = radius * o.bulge * [1, -0.8, 1.7][i]!;
    const g = dome(radius, rise, top - depths[i]! - (rise < 0 ? -rise : 0), segments);
    part(g, { colour: centre, rough: 0.03, metal: 1, light: COAT_LIGHT[i]! }, hole);
    return fade(g, rim, (x, y) => Math.hypot(x, y) / radius);
  });
}

/** Blades around a many-sided hole, each catching the light a little differently. */
function blades(outer: number, inner: number, z: number, hole: Opening): BufferGeometry {
  const count = 7;
  const position: number[] = [];
  const normal: number[] = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const b = ((i + 1) / count) * Math.PI * 2;
    const at = (angle: number, r: number) => [Math.cos(angle) * r, Math.sin(angle) * r, z];
    const reach = outer / Math.cos(Math.PI / count);
    position.push(
      ...at(a, inner),
      ...at(a, reach),
      ...at(b, reach),
      ...at(a, inner),
      ...at(b, reach),
      ...at(b, inner),
    );
    const lean = 0.35;
    const n = [Math.cos(a + 1.2) * lean, Math.sin(a + 1.2) * lean, Math.sqrt(1 - lean * lean)];
    for (let k = 0; k < 6; k++) normal.push(...n);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new Float32BufferAttribute(normal, 3));
  g.setIndex(Array.from({ length: count * 6 }, (_, i) => i));
  return part(g, { colour: 0x1b1b20, rough: 0.42, metal: 0.4, light: 0.5 }, hole);
}

/** Black barrel that narrows in steps down to the blades. */
function barrel(
  r: number,
  top: number,
  depth: number,
  steps: number,
  hole: Opening,
  segments: number,
): BufferGeometry[] {
  const pieces: BufferGeometry[] = [];
  const narrow = r * 0.42;
  for (let i = 0; i < steps; i++) {
    const outer = r - (narrow * i) / steps;
    const inner = r - (narrow * (i + 1)) / steps;
    const from = top - (depth * i) / steps;
    const to = top - (depth * (i + 1)) / steps;
    const light = 0.75 * (1 - i / (steps + 1));
    const lip = Math.min(0.09, r * 0.02);
    // The edge of each step is worn bright, which draws a fine circle.
    pieces.push(
      part(
        loft(circle(outer, segments), [
          { inset: 0, z: from },
          { inset: 0, z: to, sharp: true },
          { inset: outer - inner - lip, z: to, sharp: true },
        ]),
        { colour: BLACK, rough: 0.5, light },
        hole,
      ),
      part(
        loft(circle(outer, segments), [
          { inset: outer - inner - lip, z: to },
          { inset: outer - inner, z: to - lip },
        ]),
        { colour: 0x6a6c74, rough: 0.28, metal: 1, light },
        hole,
      ),
    );
  }
  return pieces;
}

/** Black glass well with a lens inside, for lenses and front cameras alike. */
export function eye(
  type: Lens['type'],
  r: number,
  top: number,
  hole: Opening,
  segments = 48,
): LensParts {
  const o = OPTICS[type];
  const depth = r * 0.78;
  const end = r * 0.58;
  const solids = barrel(r, top, depth, r > 2 ? 4 : 2, hole, segments);
  const floor = top - depth - 0.02;
  const pupil = loft(
    circle(end * 1.02, 24),
    [
      { inset: 0, z: floor - 0.12 },
      { inset: 0.001, z: floor - 0.12 },
    ],
    { cap: true },
  );
  solids.push(part(pupil, { colour: 0x020203, rough: 0.6, light: 0.3 }, hole));
  if (r > 1) solids.push(blades(end, end * o.aperture, floor, hole));
  return { solids, glass: coatedGlass(o, r * 0.98, top - r * 0.03, hole, segments) };
}

/** Long zooms look out through a slanted mirror behind a square window. */
function prism(r: number, top: number, hole: Opening): LensParts {
  const half = r * 0.98;
  const depth = r * 1.15;
  const corner = r * 0.2;
  const frame = box(half * 2, half * 2, corner, 4);
  const solids = [
    part(
      loft(frame, [
        { inset: 0, z: top },
        { inset: 0, z: top - 0.25, sharp: true },
        { inset: half * 0.09, z: top - 0.25, sharp: true },
        { inset: half * 0.09, z: top - depth },
      ]),
      { colour: BLACK, rough: 0.45, light: 0.7 },
      hole,
    ),
    part(
      loft(frame, [
        { inset: half * 0.09 - 0.07, z: top - 0.25 },
        { inset: half * 0.09, z: top - 0.32 },
      ]),
      { colour: 0x7a7c84, rough: 0.25, metal: 1, light: 0.8 },
      hole,
    ),
  ];
  const w = half * 0.9;
  // The mirror drops away to one side; it shows the lens lying behind it.
  const slope = (z0: number, z1: number, inset: number) => {
    const g = new BufferGeometry();
    const s = w - inset;
    const tilt = Math.atan2(z1 - z0, 2 * s);
    g.setAttribute(
      'position',
      new Float32BufferAttribute([-s, -s, z0, s, -s, z1, s, s, z1, -s, s, z0], 3),
    );
    const n = [-Math.sin(tilt), 0, Math.cos(tilt)];
    g.setAttribute('normal', new Float32BufferAttribute([...n, ...n, ...n, ...n], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    return g;
  };
  const mirror = part(
    slope(top - depth, top - 0.45, 0),
    { colour: 0x24222a, rough: 0.16, metal: 1, light: 0.6 },
    hole,
  );
  solids.push(fade(mirror, 0x08080b, (x) => (x + w) / (2 * w)));
  // Seen in the mirror, the round lens behind it is an oval lying on the slope.
  const tilt = Math.atan2(depth - 0.45, 2 * w);
  const onSlope = (g: BufferGeometry) =>
    g.rotateY(-tilt).translate(0, 0, top - (depth + 0.45) / 2 + 0.04);
  const seen = r * 0.72;
  for (const [size, colour, light] of [
    [1, 0x8a8d96, 0.6],
    [0.74, 0x5a5c64, 0.45],
    [0.5, 0x42444a, 0.4],
  ] as const) {
    const ring = loft(circle(seen * size, 40), [
      { inset: -0.1, z: 0 },
      { inset: 0, z: 0.1 },
      { inset: 0.12, z: 0.02 },
    ]);
    const black = loft(
      circle(seen * size - 0.1, 40),
      [
        { inset: 0, z: 0.03 },
        { inset: 0.01, z: 0.03 },
      ],
      { cap: true },
    );
    solids.push(
      part(onSlope(ring), { colour, rough: 0.25, metal: 1, light }, hole),
      part(
        onSlope(black).translate(0, 0, 0.02 * (1 - size)),
        { colour: 0x040406, rough: 0.4, light: 0.5 },
        hole,
      ),
    );
  }
  const [front, rear] = OPTICS.periscope.coats as [[number, number], [number, number]];
  const rise = seen * 0.16;
  const coat = part(
    dome(seen * 0.94, rise, rise + 0.14, 40),
    { colour: rear[0], rough: 0.03, metal: 1, light: 0.2 },
    hole,
  );
  fade(coat, rear[1], (x, y) => Math.hypot(x, y) / seen);
  const face = part(
    loft(
      frame,
      [
        { inset: half * 0.09, z: top - 0.3 },
        { inset: half * 0.09 + 0.01, z: top - 0.3 },
      ],
      { cap: true },
    ),
    { colour: front[0], rough: 0.02, metal: 1, light: 0.05 },
    hole,
  );
  return { solids, glass: [onSlope(coat), face] };
}

/** Three small windows instead of a lens: a scanner measures, it does not look. */
function scanner(r: number, top: number, hole: Opening): LensParts {
  const solids = [
    part(
      loft(
        circle(r, 40),
        [
          { inset: 0, z: top - 0.04 },
          { inset: 0.02, z: top - 0.05 },
        ],
        { cap: true },
      ),
      { colour: 0x0d0a10, rough: 0.2 },
      hole,
    ),
  ];
  const glass: BufferGeometry[] = [];
  for (const [x, y, size, tint] of [
    [0, r * 0.38, r * 0.34, 0x7a2438],
    [-r * 0.4, -r * 0.3, r * 0.24, 0x4a2a80],
    [r * 0.38, -r * 0.3, r * 0.26, 0x7a3a20],
  ] as const) {
    const cup = loft(
      circle(size, 24),
      [
        { inset: 0, z: top },
        { inset: size * 0.25, z: top - 0.5 },
      ],
      { cap: true },
    );
    solids.push(part(cup.translate(x, y, 0), { colour: 0x040405, rough: 0.4, light: 0.6 }, hole));
    glass.push(
      part(
        dome(size * 0.9, size * 0.3, top - 0.03, 24).translate(x, y, 0),
        { colour: tint, rough: 0.05, metal: 1 },
        hole,
      ),
    );
  }
  return { solids, glass };
}

/** Joins a round border to a square window: 0 is the circle, 1 is the square. */
const roundToSquare =
  (radius: number, half: number): Ring =>
  (step) =>
    circle(
      1,
      72,
    )(0).map((p) => {
      // How far out the square's edge is in this direction, with its corners rounded.
      const flat = half / Math.max(Math.abs(p.nx), Math.abs(p.ny));
      const soft = half * 1.29;
      const r = radius + (Math.min(flat, soft) - radius) * step;
      return { ...p, x: p.nx * r, y: p.ny * r };
    });

const isScanner = (id: string) => id === 'depthLaser' || id === 'depthTime';

/** How a lens is built, worked out from its size. Heights are above the housing. */
function measure(type: Lens['type'], id: string, r: number) {
  const metal = Math.min(1, Math.max(0.35, r * 0.11));
  const inner = r - metal;
  return {
    /** Big lenses have a grooved grip, small ones a plain bevel. */
    large: r >= 5,
    height: Math.min(1.5, 0.55 + r * 0.11),
    metal,
    inner,
    /** Radius of the glass, or half the window of a long zoom. */
    well: isScanner(id) ? inner * 0.8 : r * OPTICS[type].glass,
  };
}

const finished = new Map<string, { solid: BufferGeometry; glass: BufferGeometry }>();
const FINISHED = 16;

/** A finished lens at a place on the back. Lenses are remembered, so moving or recolouring is quick. */
function lensAt(spot: LensSpot, z: number, ring: Hex) {
  const key = [spot.id, spot.r.toFixed(2), ring].join();
  let lens = finished.get(key);
  if (!lens) {
    const { solids, glass } = lensParts(spot.type, spot.id, spot.r, ring);
    lens = { solid: mergeGeometries(solids), glass: mergeGeometries(glass) };
    if (finished.size >= FINISHED) finished.delete(finished.keys().next().value!);
    finished.set(key, lens);
  }
  return {
    solid: moved(lens.solid.clone(), spot.x, spot.y, z),
    glass: moved(lens.glass.clone(), spot.x, spot.y, z),
  };
}

/** One complete lens, facing +Z with its foot at z = 0. */
function lensParts(
  type: Lens['type'],
  id: string,
  r: number,
  ring: ColorRepresentation,
): LensParts {
  const { large, height, metal, inner, well } = measure(type, id, r);
  const level = 0.35;
  const segments = large ? 96 : 64;
  const steel = { colour: ring, rough: 0.16, metal: 1 };
  const solids: BufferGeometry[] = [];

  const shoulder = height - (large ? 0.34 : 0.45);
  const grip = large ? 0.28 : 0;
  solids.push(
    part(
      loft(circle(r, segments), [
        // Long enough to reach a curved back.
        { inset: large ? 0.14 : 0, z: -2.5 },
        ...(large
          ? [
              { inset: 0.14, z: 0.16, sharp: true },
              { inset: 0.02, z: grip - 0.02, sharp: true },
              { inset: 0.14, z: grip, sharp: true },
              { inset: 0.14, z: shoulder - 0.06, sharp: true },
              { inset: 0, z: shoulder - 0.06, sharp: true },
            ]
          : []),
        { inset: 0, z: shoulder, sharp: true },
        { inset: metal * (large ? 0.4 : 0.62), z: height, sharp: true },
        { inset: metal * 0.78, z: height, sharp: true },
        { inset: metal, z: height - 0.16, sharp: true },
        { inset: metal, z: level - 0.1 },
      ]),
      steel,
    ),
  );
  if (large)
    solids.push(
      part(
        loft(knurled(r - 0.03, Math.round(r * 15), 0.12), [
          { inset: 0, z: grip },
          { inset: 0, z: shoulder - 0.06 },
        ]),
        { ...steel, rough: 0.24 },
      ),
    );

  // Printed black border under the cover glass, then the well.
  const cover = height - 0.2;
  const under = cover - 0.12;
  const square = type === 'periscope';
  const border = square
    ? loft(roundToSquare(inner + 0.1, well), [
        { inset: 0, z: under },
        { inset: 1, z: under, sharp: true },
      ])
    : loft(circle(inner + 0.02, segments), [
        { inset: 0, z: under },
        { inset: inner - well * 1.05, z: under, sharp: true },
        { inset: inner - well, z: level },
      ]);
  solids.push(part(border, { colour: 0x0a0a0c, rough: 0.55 }));
  const size = 2 * well + 0.04;
  const hole: Opening = {
    x: 0,
    y: 0,
    width: size,
    height: size,
    radius: square ? well * 0.22 : size / 2,
    level,
    depth: r * 1.3,
  };
  const top = level - 0.02;
  const optics = isScanner(id)
    ? scanner(well, top, hole)
    : square
      ? prism(well, top, hole)
      : eye(type, well, top, hole, large ? 72 : 48);
  const front = part(
    loft(
      circle(inner, segments),
      [
        { inset: 0, z: cover },
        { inset: 0.02, z: cover },
      ],
      { cap: true },
    ),
    { colour: 0x26262c, rough: 0.01, metal: 1, light: 0.55 },
  );
  return { solids: [...solids, ...optics.solids], glass: [...optics.glass, front] };
}

// ---------------------------------------------------------------------------
// Housings
// ---------------------------------------------------------------------------

/**
 * Outline of a housing. Sides that join the frame never move past it, and turn
 * over as gently as the frame does: `wrap` is how much wider their curve is.
 */
function plateRing(p: Plate, wrap: number): Ring {
  const steps = 10;
  const isRound = p.radius >= Math.min(p.width, p.height) / 2 - 0.01;
  const softness = isRound ? 2 : 2.5;
  return (inset) => {
    const joined = 0.02 + Math.max(inset, 0) * wrap;
    const right = p.width / 2 - (p.joins.right ? joined : inset);
    const left = -p.width / 2 + (p.joins.left ? joined : inset);
    const topMove = p.joins.top ? joined : inset;
    const top = p.height / 2 - topMove;
    const low = -p.height / 2 + inset;
    const [tl, tr, br, bl] = p.corners;
    const corners = [
      { r: tr - topMove, x: right, y: top, sx: 1, sy: 1 },
      { r: tl - topMove, x: left, y: top, sx: -1, sy: 1 },
      { r: bl - inset, x: left, y: low, sx: -1, sy: -1 },
      { r: br - inset, x: right, y: low, sx: 1, sy: -1 },
    ];
    const curve = outline(2, 2, 1, softness, steps);
    const points = corners.map(({ r, x, y, sx, sy }, quarter) => {
      const radius = Math.max(r, 0);
      return curve
        .slice(quarter * (steps + 1), (quarter + 1) * (steps + 1))
        .map((q) => ({ ...q, x: x + radius * (q.x - sx), y: y + radius * (q.y - sy) }));
    });
    return points.flatMap((corner, i) => [
      ...corner,
      ...between(corner.at(-1)!, points[(i + 1) % 4]![0]!),
    ]);
  };
}

/** Points along a straight side, so that it can follow a curved back. */
function between(from: OutlinePoint, to: OutlinePoint): OutlinePoint[] {
  const count = 8;
  return Array.from({ length: count - 1 }, (_, i) => {
    const t = (i + 1) / count;
    return { ...from, x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
  });
}

/** How each housing meets the back (`foot`) and turns over at the top (`lip`). */
const EDGES: Record<Exclude<CameraHousing, 'none'>, { foot: number; lip: number }> = {
  pill: { foot: 0, lip: 0.55 },
  squircle: { foot: 1.5, lip: 0.9 },
  circle: { foot: 0, lip: 0.4 },
  bar: { foot: 0.5, lip: 0.8 },
  step: { foot: 1, lip: 1 },
  islands: { foot: 0.7, lip: 0.5 },
  slider: { foot: 0, lip: 0.4 },
};

/** A housing always stands a little proud: a height of nothing has no edge to shape. */
const raise = (design: PhoneDesign) => Math.max(design.camera.bump, 0.05);

function plateMesh(design: PhoneDesign, shape: BodyShape, p: Plate): Mesh {
  const { housing } = design.camera;
  const bump = raise(design);
  const edge = EDGES[housing as Exclude<CameraHousing, 'none'>];
  const foot = Math.min(edge.foot, bump * 0.7);
  const lip = Math.min(edge.lip, bump * 0.7);
  const top = shape.half + bump;
  const steps = 6;
  const quarter = (i: number) => (i / steps) * (Math.PI / 2);
  const profile: ProfilePoint[] = [];
  if (foot)
    for (let i = 0; i <= steps; i++)
      profile.push({
        inset: -foot * (1 - Math.sin(quarter(i))),
        z: shape.half + foot * (1 - Math.cos(quarter(i))),
      });
  else profile.push({ inset: 0, z: shape.half - 0.6 });
  for (let i = 0; i <= steps; i++)
    profile.push({
      inset: lip * (1 - Math.cos(quarter(i))),
      z: top - lip * (1 - Math.sin(quarter(i))),
    });
  const curl = Math.min(shape.back[0]!.inset, 3.4);
  const drop = Math.max(0, shape.half + shape.backZ(0) - lip);
  const isJoined = p.joins.left || p.joins.right || p.joins.top;
  // Over a curved back the foot follows the surface while the top stays level,
  // except where a housing joins the frame: there it turns over just as far.
  const bend = (x: number, y: number, z: number) => {
    const inset = Math.max(0, insetAt(p.x + x, p.y + y, shape.width, shape.height, shape.radius));
    const back = -shape.backZ(inset);
    const share = (top - z) / bump;
    const over = isJoined && inset < curl ? drop * (1 - Math.sqrt(1 - (1 - inset / curl) ** 2)) : 0;
    return top - share * (top - back) - over * Math.max(0, 1 - share);
  };
  const geometry = loft(plateRing(p, Math.max(1, curl / lip)), profile, { cap: true, bend });
  geometry.translate(p.x, p.y, 0);
  return new Mesh(grainFlat(geometry), housingMaterial(design));
}

/** Hides, cloth and wood stay on the back: a housing has to be cut from something hard. */
const HARD: readonly Look[] = ['glass', 'ceramic', 'metal', 'plastic', 'carbon'];

function housingMaterial(design: PhoneDesign) {
  const { housing, colour } = design.camera;
  // Shelves and steps are milled from the same block as the frame.
  if (housing === 'bar' || housing === 'step')
    return materialFor(pick(catalog.frames, design.frame.material), design.frame.finish, colour);
  const back = pick(catalog.backs, design.back.material);
  if (housing === 'pill' || !HARD.includes(back.look)) return surface('glass', 'gloss', colour);
  return materialFor(back, design.back.finish, colour);
}

/** Polished edge around a round housing, like the bezel of a watch. */
function plateRim(p: Plate, z: number, ring: Hex): BufferGeometry {
  const rim = loft(circle(p.width / 2 + 0.08, 120), [
    { inset: 0, z: z - 0.75, sharp: true },
    { inset: 0, z: z - 0.4, sharp: true },
    { inset: 0.62, z: z + 0.14, sharp: true },
    { inset: 0.86, z: z + 0.14, sharp: true },
    { inset: 1, z },
  ]);
  return moved(part(rim, { colour: ring, rough: 0.14, metal: 1 }), p.x, p.y, 0);
}

/** Smoked glass set into a bar, a touch proud of it, in a thin bright rim. */
function windowMeshes(
  b: Box,
  z: number,
  colour: Hex,
  ring: Hex,
): { glass: Mesh; rim: BufferGeometry } {
  const outlineOf = box(b.width, b.height, b.radius, 14);
  const g = loft(
    outlineOf,
    [
      { inset: 0.2, z },
      { inset: 0.2, z: z + 0.12 },
      { inset: 0.32, z: z + 0.2 },
    ],
    { cap: true },
  );
  const smoke = new Color(colour).lerp(new Color(0x050506), 0.9);
  const rim = loft(outlineOf, [
    { inset: 0, z: z - 0.1 },
    { inset: 0, z: z + 0.04 },
    { inset: 0.08, z: z + 0.14 },
    { inset: 0.22, z: z + 0.1 },
  ]);
  return {
    glass: new Mesh(
      g.translate(b.x, b.y, 0),
      surface('glass', 'gloss', `#${smoke.getHexString()}`),
    ),
    rim: moved(part(rim, { colour: ring, rough: 0.2, metal: 1 }), b.x, b.y, 0),
  };
}

// ---------------------------------------------------------------------------
// Flash and print
// ---------------------------------------------------------------------------

function canvas(width: number, height: number): CanvasRenderingContext2D {
  const element = document.createElement('canvas');
  element.width = width;
  element.height = height;
  return element.getContext('2d')!;
}

/** The ribbed lens over a flash, with the yellow light underneath showing through. */
function flashTextures(dual: boolean): { colour: CanvasTexture; ribs: CanvasTexture } {
  const size = 256;
  const c = canvas(size, size);
  c.fillStyle = '#e9e6dc';
  c.fillRect(0, 0, size, size);
  const chip = (x: number, tint: string, edge: string) => {
    const glow = c.createRadialGradient(x, size / 2, 6, x, size / 2, size * (dual ? 0.24 : 0.4));
    glow.addColorStop(0, tint);
    glow.addColorStop(0.62, edge);
    glow.addColorStop(1, 'rgba(236,232,220,0)');
    c.fillStyle = glow;
    c.fillRect(0, 0, size, size);
  };
  if (dual) {
    chip(size * 0.31, '#ffe98a', '#f1cf55');
    chip(size * 0.69, '#ffb765', '#e8944a');
  } else chip(size / 2, '#ffee9c', '#f0cf52');
  const ribs = canvas(size, size);
  for (let r = size / 2; r > 0; r -= 1) {
    const v = Math.round(((r / 11) % 1) * 255);
    ribs.fillStyle = `rgb(${v},${v},${v})`;
    ribs.beginPath();
    ribs.arc(size / 2, size / 2, r, 0, Math.PI * 2);
    ribs.fill();
  }
  c.globalAlpha = 0.16;
  c.globalCompositeOperation = 'multiply';
  c.drawImage(ribs.canvas, 0, 0);
  const colour = new CanvasTexture(c.canvas);
  colour.colorSpace = SRGBColorSpace;
  return { colour, ribs: new CanvasTexture(ribs.canvas) };
}

const flashes = new Map<boolean, MeshPhysicalMaterial>();
function flashMaterial(dual: boolean): MeshPhysicalMaterial {
  let m = flashes.get(dual);
  if (!m) {
    const { colour, ribs } = flashTextures(dual);
    m = new MeshPhysicalMaterial({
      map: colour,
      bumpMap: ribs,
      bumpScale: 1.2,
      roughness: 0.25,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
    });
    m.userData.shared = true;
    flashes.set(dual, m);
  }
  return m;
}

/** A flat face with its picture laid straight across. */
function pictureDisc(x: number, y: number, z: number, r: number): BufferGeometry {
  const g = loft(
    circle(r, 40),
    [
      { inset: 0, z: z - 0.05 },
      { inset: 0.08, z },
    ],
    { cap: true },
  );
  const at = g.getAttribute('position');
  const uv = Array.from({ length: at.count }, (_, i) => [
    at.getX(i) / r / 2 + 0.5,
    at.getY(i) / r / 2 + 0.5,
  ]).flat();
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  return g.translate(x, y, 0);
}

/** Focal length on a full-size camera, rounded the way makers print it. */
const focal = (l: Lens) => Math.round(({ 0.5: 13, 0.6: 15 }[l.zoom] ?? 25 * l.zoom) as number);

function ringText(l: Lens): string {
  if (l.type === 'depth') return 'DEPTH';
  if (l.type === 'macro') return `MACRO  ${l.megapixels} MP`;
  if (l.type === 'periscope') return `${focal(l)} mm`;
  const speed = (1.4 + (100 - l.quality) / 60).toFixed(1);
  return `${focal(l)} mm   1:${speed}   ${l.megapixels} MP`;
}

function markText(lenses: Lens[]): string {
  const range = lenses.filter((l) => l.type !== 'macro' && l.type !== 'depth').map(focal);
  const [low, high] = [Math.min(...range), Math.max(...range)];
  if (!range.length) return 'OPTICAL';
  return low === high ? `OPTICAL ${low} mm` : `OPTICAL ${low}–${high} mm`;
}

const ROW = 64;
const FONT = '"Instrument Sans Variable", system-ui, sans-serif';

const printed = new Map<string, CanvasTexture>();

/** All the lettering on one camera, a line each: first round the lenses, then on the housing. */
function lettering(lines: { text: string; colour: string }[]): CanvasTexture {
  const key = JSON.stringify(lines);
  const old = printed.get(key);
  if (old) return old;
  const c = canvas(1024, ROW * 8);
  const print = () => {
    c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `600 40px ${FONT}`;
    c.letterSpacing = '4px';
    lines.forEach(({ text, colour }, i) => {
      c.fillStyle = colour;
      c.fillText(text, 512, ROW * (i + 0.5) + 2);
    });
  };
  const t = new CanvasTexture(c.canvas);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  t.userData.shared = true;
  print();
  paintAgainWithFont(t, print);
  if (printed.size >= 6) {
    const [name, oldest] = printed.entries().next().value!;
    oldest.dispose();
    printed.delete(name);
  }
  printed.set(key, t);
  return t;
}

/** Words drawn before the typeface arrives are drawn again once it is here. */
export function paintAgainWithFont(texture: CanvasTexture, paint: () => void) {
  if (fontReady()) return;
  void loadFont().then(() => {
    paint();
    texture.needsUpdate = true;
  });
}

const rowUv = (row: number, across: number, up: number): [number, number] => [
  across,
  1 - (row + 1 - up) / 8,
];

/** A line of text bent round the top of a lens, inside its ring. */
function textArc(spot: LensSpot, z: number, row: number): BufferGeometry {
  const { inner, well } = measure(spot.type, spot.id, spot.r);
  const middle = (inner + well * 1.05) / 2;
  const height = Math.min(1, (inner - well * 1.05) * 0.7);
  const width = (height / ROW) * 1024;
  const sweep = Math.min(width / middle, Math.PI * 1.6);
  const steps = 32;
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const k = i / steps;
    const a = Math.PI / 2 + sweep / 2 - sweep * k;
    for (const up of [0, 1]) {
      const r = middle + (up - 0.5) * height;
      position.push(spot.x + Math.cos(a) * r, spot.y + Math.sin(a) * r, z);
      uv.push(...rowUv(row, k, up));
    }
    if (i) index.push(2 * i - 2, 2 * i, 2 * i + 1, 2 * i - 2, 2 * i + 1, 2 * i - 1);
  }
  return textPiece(position, uv, index);
}

function textLine(mark: Mark, z: number, row: number): BufferGeometry {
  // The middle part of the row is stretched to the length asked for.
  const height = mark.height;
  const width = mark.length;
  const share = Math.min(1, ((width / height) * ROW) / 1024);
  const [c, s] = [Math.cos(mark.turn), Math.sin(mark.turn)];
  const position: number[] = [];
  const uv: number[] = [];
  for (const [u, v] of [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ] as const) {
    const [dx, dy] = [(u - 0.5) * width, (v - 0.5) * height];
    position.push(mark.x + dx * c - dy * s, mark.y + dx * s + dy * c, z);
    uv.push(...rowUv(row, 0.5 + (u - 0.5) * share, v));
  }
  return textPiece(position, uv, [0, 1, 2, 0, 2, 3]);
}

function textPiece(position: number[], uv: number[], index: number[]): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(position, 3));
  g.setAttribute(
    'normal',
    new Float32BufferAttribute(
      position.map((_, i) => (i % 3 === 2 ? 1 : 0)),
      3,
    ),
  );
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}

/** Black or white, whichever shows on a colour. */
function inkOn(colour: ColorRepresentation): string {
  const { r, g, b } = new Color(colour);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.25
    ? 'rgba(20,20,22,0.72)'
    : 'rgba(255,255,255,0.78)';
}

// ---------------------------------------------------------------------------
// The whole camera
// ---------------------------------------------------------------------------

/** Ring-shaped light: a frosted cover with a circle of small lamps glowing through it. */
function ringLightParts(inner: number, outer: number, z: number): BufferGeometry[] {
  const lamps = 24;
  const middle = (inner + outer) / 2;
  const cover = part(
    loft(circle(outer, lamps * 6), [
      { inset: 0, z: z - 0.3 },
      { inset: 0, z: z + 0.1 },
      { inset: 0.16, z: z + 0.22 },
      { inset: (outer - inner) / 2, z: z + 0.26 },
      { inset: outer - inner - 0.16, z: z + 0.22 },
      { inset: outer - inner, z },
    ]),
    { colour: 0xe4e0d4, rough: 0.3 },
  );
  fade(cover, 0xf6cf74, (x, y) => {
    const between = Math.abs(Math.hypot(x, y) - middle) / ((outer - inner) / 2);
    return (0.5 + 0.5 * Math.cos(lamps * Math.atan2(y, x))) ** 2 * (1 - between);
  });
  return [cover];
}

/** A shallow dish in a ring, for home buttons and fingerprint readers. Drawn almost flat, shaded as a dish. */
export function dish(
  r: number,
  z: number,
  ring: ColorRepresentation,
  colour: ColorRepresentation,
  metal = true,
): BufferGeometry[] {
  const flatten = (_x: number, _y: number, h: number) =>
    z + 0.03 + Math.max(h, 0) + Math.min(h, 0) * 0.04;
  return [
    part(
      loft(
        circle(r, 64),
        [
          { inset: 0, z: -0.1 },
          { inset: 0.12, z: 0.1, sharp: true },
          { inset: 0.4, z: 0.1, sharp: true },
          { inset: 0.75, z: -0.3 },
        ],
        { bend: flatten },
      ),
      { colour: ring, rough: 0.14, metal: metal ? 1 : 0 },
    ),
    part(
      loft(
        circle(r - 0.72, 48),
        [
          { inset: 0, z: -0.3 },
          { inset: r * 0.12, z: -0.62 },
          { inset: r * 0.3, z: -0.85 },
          { inset: r * 0.55, z: -0.98 },
        ],
        { cap: true, bend: flatten },
      ),
      { colour, rough: 0.3 },
    ),
  ];
}

/** Everything on the back, seen from behind: +Z out of the back, +X to the right. */
/** How far off a ring sits that nobody has set straight, in mm. */
const OFF = { x: 1.1, y: -0.7 };

/** `amiss` is a fault of the factory: the second ring sits crooked, or the cover has stopped half way. */
export function buildCameras(
  design: PhoneDesign,
  shape: BodyShape,
  amiss?: 'crooked' | 'half',
): Group {
  const group = new Group();
  const { housing, ring, colour, flash } = design.camera;
  const bump = raise(design);
  const layout = cameraLayout(design);
  const raised = housing !== 'none';
  const top = shape.half + (raised ? bump : 0);
  /** Lenses in a bar stand on its window. */
  const base = top + (layout.window ? 0.18 : 0);
  const solids: BufferGeometry[] = [];
  const glass: BufferGeometry[] = [];
  const texts: BufferGeometry[] = [];
  const lines: { text: string; colour: string }[] = [];

  layout.plates.forEach((p) => group.add(plateMesh(design, shape, p)));
  if (housing === 'circle') solids.push(...layout.plates.map((p) => plateRim(p, base, ring)));
  if (layout.window) {
    const { glass: pane, rim } = windowMeshes(layout.window, top - 0.02, colour, ring);
    group.add(pane);
    solids.push(rim);
  }
  if (layout.microphone) {
    const { x, y, r } = layout.microphone;
    const hole = loft(
      circle(r, 16),
      [
        { inset: 0, z: 0.02 },
        { inset: 0.02, z: 0.02 },
      ],
      { cap: true },
    );
    solids.push(moved(part(hole, { colour: 0x030304, rough: 0.8, light: 0.4 }), x, y, base));
  }

  if (layout.lid) {
    const { x, r, y } = layout.lid;
    const half = amiss === 'half' ? (x + layout.lenses[0]!.x) / 2 : x;
    solids.push(
      ...slidingCover(
        layout.plates[0]!,
        { x: half, y, r },
        base + (amiss === 'half' ? 1.2 : 0),
        colour,
        ring,
      ),
    );
  }

  for (const [i, { ...spot }] of layout.lenses.entries()) {
    if (i === 1 && amiss === 'crooked')
      Object.assign(spot, { x: spot.x + OFF.x, y: spot.y + OFF.y });
    const lens = lensAt(spot, base, ring);
    solids.push(lens.solid);
    glass.push(lens.glass);
    if (spot.r < 3) continue;
    const under = base + measure(spot.type, spot.id, spot.r).height - 0.31;
    texts.push(textArc(spot, under, lines.length));
    lines.push({ text: ringText(pick(catalog.lenses, spot.id)), colour: 'rgba(236,236,240,0.82)' });
  }
  if (layout.mark && raised) {
    texts.push(textLine(layout.mark, top + 0.02, lines.length));
    lines.push({
      text: markText(design.camera.lenses.map((id) => pick(catalog.lenses, id))),
      colour: inkOn(colour),
    });
  }
  if (layout.ringLight) {
    const { x, y, inner, outer } = layout.ringLight;
    ringLightParts(inner, outer, base).forEach((g) => solids.push(moved(g, x, y, 0)));
  }
  if (layout.flash && flash === 'xenon') {
    const { rim, pane } = xenonFlash(layout.flash, base, ring);
    solids.push(rim);
    group.add(pane);
  } else if (layout.flash) {
    const { x, y, r } = layout.flash;
    const surround = loft(circle(r, 48), [
      { inset: 0, z: base - 2 },
      { inset: 0, z: base + 0.06, sharp: true },
      { inset: 0.1, z: base + 0.14, sharp: true },
      { inset: 0.22, z: base + 0.14, sharp: true },
      { inset: 0.3, z: base },
    ]);
    solids.push(moved(part(surround, { colour: ring, rough: 0.25, metal: 1 }), x, y, 0));
    group.add(new Mesh(pictureDisc(x, y, base + 0.1, r - 0.26), flashMaterial(flash === 'dual')));
  }
  if (layout.reader) {
    const { x, y, r } = layout.reader;
    dish(r, shape.half, ring, design.back.colour).forEach((g) => solids.push(moved(g, x, y, 0)));
  }

  const metal = assemble(solids, solidParts);
  if (metal) group.add(metal);
  if (texts.length) {
    const print = new MeshStandardMaterial({
      map: lettering(lines),
      transparent: true,
      depthWrite: false,
      roughness: 0.5,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
    });
    group.add(new Mesh(mergeGeometries(texts), print));
  }
  const shine = assemble(glass, glassParts);
  if (shine) {
    shine.renderOrder = 1;
    group.add(shine);
  }
  return group;
}

/** Moves a part, and the opening it belongs to. */
export function moved(g: BufferGeometry, x: number, y: number, z: number): BufferGeometry {
  g.translate(x, y, z);
  const hole = g.getAttribute('hole');
  const rim = g.getAttribute('rim');
  for (let i = 0; i < hole.count; i++) {
    hole.setXY(i, hole.getX(i) + x, hole.getY(i) + y);
    rim.setZ(i, rim.getZ(i) + z);
  }
  return g;
}

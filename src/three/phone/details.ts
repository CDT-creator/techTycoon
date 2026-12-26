import {
  type BufferGeometry,
  CanvasTexture,
  Color,
  Float32BufferAttribute,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { catalog, pick } from '../../design/catalog';
import {
  type Box,
  type EdgePart,
  edgeLayout,
  type FrontKey,
  frontLayout,
  type Side,
} from '../../design/layout';
import type { Hex, PhoneDesign, Port } from '../../design/types';
import {
  assemble,
  box,
  circle,
  dish,
  dome,
  eye,
  fade,
  glassParts,
  loft,
  moved,
  type Opening,
  part,
  type PartLook,
  type Ring,
  solidParts,
} from './camera';
import { type BodyShape, insetAt } from './shape';

const STEEL: PartLook = { colour: 0xc9cbd0, rough: 0.3, metal: 1 };
const GOLD: PartLook = { colour: 0xe2b866, rough: 0.28, metal: 1 };
const DARK: PartLook = { colour: 0x070708, rough: 0.7, light: 0.5 };

// ---------------------------------------------------------------------------
// Edges. Each side is built flat: +X along the edge, +Y towards the front of
// the phone and +Z outwards, with z = 0 at the outermost point of the frame.
// ---------------------------------------------------------------------------

/** How far the frame falls back from its outermost point, at a depth through the phone. */
function fallAt(shape: BodyShape, z: number): number {
  const side = shape.frame.slice(1, -1);
  const last = side[side.length - 1]!;
  if (z <= side[0]!.z) return side[0]!.inset;
  for (let i = 0; i < side.length - 1; i++) {
    const [a, b] = [side[i]!, side[i + 1]!];
    if (z > b.z) continue;
    return b.z === a.z ? b.inset : a.inset + ((b.inset - a.inset) * (z - a.z)) / (b.z - a.z);
  }
  return last.inset;
}

interface Wall {
  side: Side;
  pieces: BufferGeometry[];
  /** Height of the surface at a distance from the middle of the wall. */
  at(y: number): number;
  /** Where a part goes along the edge. */
  along(p: EdgePart): number;
}

const DIRECTIONS: Record<Side, { along: Vector3; out: Vector3 }> = {
  right: { along: new Vector3(0, 1, 0), out: new Vector3(1, 0, 0) },
  left: { along: new Vector3(0, -1, 0), out: new Vector3(-1, 0, 0) },
  bottom: { along: new Vector3(1, 0, 0), out: new Vector3(0, -1, 0) },
  top: { along: new Vector3(-1, 0, 0), out: new Vector3(0, 1, 0) },
};

const middleOf = (shape: BodyShape) => (shape.wall.from + shape.wall.to) / 2;

function wall(side: Side, shape: BodyShape): Wall {
  const middle = middleOf(shape);
  const turned = side === 'left' || side === 'top' ? -1 : 1;
  return {
    side,
    pieces: [],
    at: (y) => -fallAt(shape, y + middle),
    along: (p) => p.at * turned,
  };
}

/** Turns a finished wall into place. */
function stand(w: Wall, shape: BodyShape): Mesh | null {
  const mesh = assemble(w.pieces, solidParts);
  if (!mesh) return null;
  const { along, out } = DIRECTIONS[w.side];
  const reach = w.side === 'left' || w.side === 'right' ? shape.width / 2 : shape.height / 2;
  mesh.applyMatrix4(new Matrix4().makeBasis(along, new Vector3(0, 0, 1), out));
  mesh.position.copy(out).multiplyScalar(reach).setZ(middleOf(shape));
  return mesh;
}

/** A thin dark line around something, lying on the wall. */
function gap(w: Wall, x: number, ring: Ring, width: number) {
  const g = loft(
    ring,
    [
      { inset: -width, z: 0 },
      { inset: 0.05, z: 0 },
    ],
    {
      bend: (_x, y) => w.at(y) + 0.02,
    },
  );
  w.pieces.push(part(g.translate(x, 0, 0), { colour: 0x050506, rough: 0.8, light: 0.4 }));
}

/** The bright cut edge of a hole. Drawn nearly flat, but shaded as a real cut. */
function cutEdge(w: Wall, x: number, ring: Ring, width: number, look: PartLook) {
  const g = loft(
    ring,
    [
      { inset: -width, z: 0 },
      { inset: 0.02, z: -width },
    ],
    {
      bend: (_x, y, z) => w.at(y) + 0.05 + z * 0.05,
    },
  );
  w.pieces.push(part(g.translate(x, 0, 0), look));
}

/** Walls and floor of a hole. The light runs out quickly on the way down. */
function shaft(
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

/** A key that stands a little proud of the frame, with rounded edges. */
function key(w: Wall, x: number, length: number, width: number, raise: number, look: PartLook) {
  const ring = box(length, width, Math.min(width / 2, 1.2), 7);
  const edge = Math.min(0.24, raise * 0.7);
  const profile = [
    { inset: 0, z: -0.9 },
    { inset: 0, z: raise - edge },
    { inset: edge * 0.3, z: raise - edge * 0.3 },
    { inset: edge, z: raise },
  ];
  w.pieces.push(part(loft(ring, profile, { cap: true }).translate(x, 0, 0), look));
  gap(w, x, ring, 0.16);
}

function sideKey(w: Wall, p: EdgePart, look: PartLook, reader: boolean) {
  const x = w.along(p);
  const { length, width } = p;
  if (p.kind === 'mute') {
    const ring = box(length, width, 0.7, 5);
    const hole: Opening = {
      x: 0,
      y: 0,
      width: length,
      height: width,
      radius: 0.7,
      level: 0.03,
      depth: 0.5,
    };
    const mark = loft(
      box(length * 0.5, width * 0.86, 0.3, 3),
      [
        { inset: 0, z: -0.42 },
        { inset: 0.01, z: -0.42 },
      ],
      { cap: true },
    );
    const inside = [
      ...shaft(ring, 0.5, look, hole, { colour: 0x1a1a1c, rough: 0.6, light: 0.7 }),
      part(mark.translate(-length * 0.25, 0, 0), { colour: 0xff6a2b, rough: 0.5 }, hole),
    ];
    w.pieces.push(...inside.map((g) => moved(g, x, 0, 0)));
    cutEdge(w, x, ring, 0.14, look);
    const slider = loft(
      box(length * 0.46, width * 0.8, 0.45, 4),
      [
        { inset: 0, z: -0.3 },
        { inset: 0, z: 0.42 },
        { inset: 0.16, z: 0.56 },
      ],
      { cap: true },
    );
    w.pieces.push(part(slider.translate(x + length * 0.21, 0, 0), look));
    return;
  }
  if (p.kind === 'power' && reader) {
    // Flat and polished, so a finger can rest on it.
    const ring = box(length, width, width / 2, 8);
    gap(w, x, ring, 0.14);
    const rim = loft(ring, [
      { inset: 0, z: -0.6 },
      { inset: 0, z: 0.08, sharp: true },
      { inset: 0.22, z: 0.18, sharp: true },
      { inset: 0.4, z: 0.04 },
    ]);
    const pad = loft(
      ring,
      [
        { inset: 0.36, z: 0.05 },
        { inset: 0.6, z: 0.06 },
      ],
      { cap: true },
    );
    w.pieces.push(
      part(rim.translate(x, 0, 0), { ...look, rough: 0.12, metal: 1 }),
      part(pad.translate(x, 0, 0), {
        colour: new Color(look.colour).multiplyScalar(0.35),
        rough: 0.12,
      }),
    );
    return;
  }
  key(w, x, length, width, 0.5, look);
  if (p.kind === 'camera') {
    // A second, inner step: half a press focuses, a full one takes the picture.
    const shutter = loft(
      box(length * 0.62, width * 0.6, width * 0.3, 7),
      [
        { inset: 0, z: 0.44 },
        { inset: 0, z: 0.68, sharp: true },
        { inset: 0.14, z: 0.78, sharp: true },
      ],
      { cap: true },
    );
    w.pieces.push(part(shutter.translate(x, 0, 0), { ...look, rough: 0.14 }));
  }
  if (p.kind === 'action') {
    const dot = loft(
      circle(width * 0.24, 24),
      [
        { inset: 0, z: 0.5 },
        { inset: 0.1, z: 0.58 },
      ],
      { cap: true },
    );
    w.pieces.push(part(dot.translate(x, 0, 0), { ...look, rough: 0.14 }));
  }
}

function tray(w: Wall, p: EdgePart, look: PartLook) {
  const x = w.along(p);
  gap(w, x, box(p.length, p.width, p.width / 2, 7), 0.11);
  pinHole(w, x + p.length / 2 - p.width / 2, 0.42, look);
}

/** A small drilled hole: microphones and the eject pin. */
function pinHole(w: Wall, x: number, radius: number, look: PartLook) {
  const ring = circle(radius, 16);
  const hole: Opening = {
    x: 0,
    y: 0,
    width: 2 * radius,
    height: 2 * radius,
    radius,
    level: 0.03,
    depth: 1.4,
  };
  w.pieces.push(...shaft(ring, 1.4, look, hole).map((g) => moved(g, x, 0, w.at(0))));
  cutEdge(w, x, ring, 0.09, look);
}

function grille(w: Wall, p: EdgePart, kind: PhoneDesign['details']['grille'], look: PartLook) {
  const x = w.along(p);
  const { length, width } = p;
  const slot = (cx: number, long: number, wide: number, depth: number, floor?: PartLook) => {
    const radius = wide / 2;
    const ring = box(long, wide, radius, 6);
    const hole: Opening = { x: 0, y: 0, width: long, height: wide, radius, level: 0.03, depth };
    w.pieces.push(...shaft(ring, depth, look, hole, floor).map((g) => moved(g, cx, 0, 0)));
    cutEdge(w, cx, ring, 0.12, look);
    return hole;
  };
  /** Rows of tiny holes in a metal sheet. */
  const mesh = (long: number, wide: number, z: number, pitch: number, hole: Opening) => {
    const dots: BufferGeometry[] = [];
    const rows = Math.max(1, Math.floor(wide / (pitch * 0.87)));
    const across = Math.floor(long / pitch);
    for (let r = 0; r < rows; r++)
      for (let i = 0; i <= across; i++) {
        const dx = (i - across / 2 + (r % 2) / 2) * pitch;
        if (Math.abs(dx) > long / 2 - pitch * 0.5) continue;
        const dot = loft(
          circle(pitch * 0.33, 6),
          [
            { inset: 0, z },
            { inset: 0.01, z: z + 0.001 },
          ],
          { cap: true },
        );
        dots.push(dot.translate(dx, (r - (rows - 1) / 2) * pitch * 0.87, 0));
      }
    const sheet = mergeGeometries(dots);
    dots.forEach((d) => d.dispose());
    w.pieces.push(moved(part(sheet, DARK, hole), x, 0, 0));
  };
  if (kind === 'dots') {
    const count = Math.max(2, Math.round(length / 2.2));
    const pitch = length / count;
    for (let i = 0; i < count; i++) pinHole(w, x + (i - (count - 1) / 2) * pitch, width / 2, look);
  } else if (kind === 'slots') {
    const long = (length - 1.6) / 2;
    slot(x - (long + 1.6) / 2, long, width, 1.2);
    slot(x + (long + 1.6) / 2, long, width, 1.2);
  } else {
    const sheet = {
      colour: kind === 'mesh' ? 0x55565c : 0x222226,
      rough: 0.4,
      metal: 1,
      light: kind === 'mesh' ? 0.8 : 0.5,
    };
    const depth = kind === 'mesh' ? 0.25 : 0.8;
    const hole = slot(x, length, width, depth, sheet);
    mesh(length, width, 0.01 - depth, 0.46, hole);
  }
}

/** The little contacts inside a plug, on the end and both faces of the tongue. */
function tongue(
  length: number,
  height: number,
  y: number,
  count: number,
  depth: number,
  hole: Opening,
): BufferGeometry[] {
  const top = -0.75;
  const slab = loft(
    box(length, height, Math.min(0.2, height / 2), 3),
    [
      { inset: 0, z: -depth },
      { inset: 0, z: top, sharp: true },
      { inset: 0.06, z: top + 0.05, sharp: true },
    ],
    { cap: true },
  );
  const pieces = [
    part(slab.translate(0, y, 0), { colour: 0x18181b, rough: 0.45, light: 0.8 }, hole),
  ];
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.5) / count - 0.5) * (length - 0.5);
    const pad = loft(
      box((length / count) * 0.5, height + 0.03, 0.05, 1),
      [
        { inset: 0, z: -depth },
        { inset: 0, z: top - 0.35, sharp: true },
      ],
      { cap: true },
    );
    pieces.push(part(pad.translate(x, y, 0), { ...GOLD, light: 0.8 }, hole));
  }
  return pieces;
}

function port(w: Wall, p: EdgePart, kind: Port, look: PartLook) {
  const x = w.along(p);
  const { length, width } = p;
  const round = kind === 'barrel';
  const taper = kind === 'micro' ? 0.55 : kind === 'mini' ? 0.4 : 0;
  // Wedge-shaped plugs are given by their widest side.
  const long = length - 2 * taper;
  const radius = round || kind === 'reversible' || kind === 'magnetic' ? width / 2 : 0.45;
  const ring = round ? circle(width / 2, 40) : box(long, width, radius, 8, taper);
  const depth = kind === 'magnetic' ? 0.55 : 4.5;
  const hole: Opening = {
    x: 0,
    y: 0,
    width: long,
    height: width,
    radius,
    taper,
    level: 0.03,
    depth,
  };
  const inside: BufferGeometry[] = [];
  if (kind === 'magnetic') {
    inside.push(...shaft(ring, depth, STEEL, hole, { colour: 0x2a2b2f, rough: 0.35, light: 0.9 }));
    for (let i = 0; i < 5; i++) {
      const pin = dome(Math.min(0.62, width * 0.24), 0.22, -0.3, 20).translate(
        (i - 2) * long * 0.17,
        0,
        0,
      );
      inside.push(part(pin, GOLD, hole));
    }
  } else {
    inside.push(...shaft(ring, depth, { ...STEEL, light: 0.8 }, hole));
    if (round) {
      const pin = loft(
        circle(width * 0.14, 16),
        [
          { inset: 0, z: -depth },
          { inset: 0, z: -0.9 },
          { inset: width * 0.05, z: -0.7 },
        ],
        { cap: true },
      );
      inside.push(part(pin, STEEL, hole));
    }
    if (kind === 'reversible')
      inside.push(...tongue(long * 0.72, Math.min(0.75, width * 0.24), 0, 12, depth, hole));
    if (kind === 'micro') inside.push(...tongue(long * 0.62, 0.5, width * 0.12, 5, depth, hole));
    if (kind === 'mini') inside.push(...tongue(long * 0.6, 0.8, width * 0.1, 5, depth, hole));
  }
  w.pieces.push(...inside.map((g) => moved(g, x, 0, 0)));
  cutEdge(w, x, ring, 0.22, { ...look, rough: 0.16 });
}

function headphone(w: Wall, p: EdgePart, look: PartLook) {
  const x = w.along(p);
  const outer = p.length / 2;
  const r = Math.max(outer - 0.8, outer * 0.6);
  const hole: Opening = {
    x: 0,
    y: 0,
    width: 2 * r,
    height: 2 * r,
    radius: r,
    level: 0.03,
    depth: 6,
  };
  const collar = loft(circle(outer, 48), [
    { inset: 0, z: -0.8 },
    { inset: 0, z: 0.1, sharp: true },
    { inset: 0.16, z: 0.2, sharp: true },
    { inset: (outer - r) * 0.55, z: 0.2, sharp: true },
    { inset: outer - r, z: 0.03 },
  ]);
  // Dark tube with a gold contact for each ring of the plug.
  const bore = circle(r, 40);
  const inside = shaft(bore, 6, DARK, hole).slice(1);
  let from = 0;
  for (const [to, look] of [
    [-0.8, DARK],
    [-1.4, GOLD],
    [-2.4, DARK],
    [-3, GOLD],
    [-6, DARK],
  ] as const) {
    const ring = loft(bore, [
      { inset: 0, z: from },
      { inset: 0, z: to },
    ]);
    inside.push(part(ring, { ...look, light: look === GOLD ? 0.85 + to * 0.15 : 0.5 }, hole));
    from = to;
  }
  w.pieces.push(
    ...inside.map((g) => moved(g, x, 0, 0)),
    part(collar.translate(x, 0, 0), { ...look, rough: 0.16, metal: 1 }),
  );
  gap(w, x, circle(outer, 48), 0.07);
}

/** End of a pen that slides into the frame. */
function stylus(w: Wall, p: EdgePart, look: PartLook) {
  const x = w.along(p);
  const ring = box(p.length, p.width, Math.min(p.width / 2, 1.6), 7);
  gap(w, x, ring, 0.14);
  const cap = loft(
    ring,
    [
      { inset: 0, z: -0.8 },
      { inset: 0, z: 0.02 },
      { inset: 0.12, z: 0.14 },
      { inset: 0.3, z: 0.18, sharp: true },
      { inset: 0.42, z: 0.1, sharp: true },
      { inset: 0.54, z: 0.18, sharp: true },
    ],
    { cap: true },
  );
  w.pieces.push(part(cap.translate(x, 0, 0), look));
}

/** Plastic break in a metal frame that lets the radio out. Follows the frame from back to front. */
function antenna(w: Wall, p: EdgePart, shape: BodyShape, colour: Color) {
  const x = w.along(p);
  const middle = middleOf(shape);
  const profile = shape.frame.slice(1, -1);
  const lift = 0.02;
  const position: number[] = [];
  const normal: number[] = [];
  const index: number[] = [];
  profile.forEach((q, i) => {
    const a = profile[Math.max(0, i - 1)]!;
    const b = profile[Math.min(profile.length - 1, i + 1)]!;
    const len = Math.hypot(b.z - a.z, b.inset - a.inset) || 1;
    const out = (b.z - a.z) / len;
    const up = (b.inset - a.inset) / len;
    for (const side of [-0.5, 0.5]) {
      position.push(x + side * p.length, q.z - middle + up * lift, -q.inset + out * lift);
      normal.push(0, up, out);
    }
    if (i) index.push(2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i - 2, 2 * i + 1, 2 * i);
  });
  const g = loft(circle(1, 3), [
    { inset: 0, z: 0 },
    { inset: 0.5, z: 0 },
  ]);
  g.setAttribute('position', new Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new Float32BufferAttribute(normal, 3));
  g.setIndex(index);
  w.pieces.push(part(g, { colour, rough: 0.55 }));
}

function buildFrameParts(design: PhoneDesign, shape: BodyShape): Group {
  const group = new Group();
  const metal = pick(catalog.frames, design.frame.material).look === 'metal';
  const { details } = design;
  const keyLook: PartLook = {
    colour: details.keyColour,
    rough: metal ? 0.26 : 0.4,
    metal: metal ? 1 : 0,
  };
  const frameLook: PartLook = { colour: design.frame.colour, rough: 0.3, metal: metal ? 1 : 0 };
  const strip = new Color(design.frame.colour);
  strip.lerp(new Color(strip.getHSL({ h: 0, s: 0, l: 0 }).l > 0.35 ? 0x3c3c40 : 0xa0a0a6), 0.35);

  const { parts } = edgeLayout(design);
  for (const side of ['right', 'left', 'bottom', 'top'] as const) {
    const w = wall(side, shape);
    for (const p of parts.filter((q) => q.side === side)) {
      if (p.kind === 'tray') tray(w, p, frameLook);
      else if (p.kind === 'port') port(w, p, details.port, frameLook);
      else if (p.kind === 'headphone') headphone(w, p, frameLook);
      else if (p.kind === 'grille') grille(w, p, details.grille, frameLook);
      else if (p.kind === 'microphone')
        pinHole(w, w.along(p), Math.min(0.4, p.width / 2), frameLook);
      else if (p.kind === 'stylus') stylus(w, p, keyLook);
      else if (p.kind === 'infrared') w.pieces.push(...infrared(w, p));
      else if (p.kind === 'antenna') {
        if (metal) antenna(w, p, shape, strip);
      } else sideKey(w, p, keyLook, design.inside.unlock === 'side');
    }
    const mesh = stand(w, shape);
    if (mesh) group.add(mesh);
  }
  return group;
}

function infrared(w: Wall, p: EdgePart): BufferGeometry[] {
  const x = w.along(p);
  gap(w, x, circle(p.length / 2, 28), 0.08);
  return [
    part(dome(p.length / 2, 0.22, 0.2, 28).translate(x, 0, 0), { colour: 0x16060a, rough: 0.08 }),
  ];
}

// ---------------------------------------------------------------------------
// Front
// ---------------------------------------------------------------------------

const GLYPHS = ['touchBack', 'touchHome', 'touchMenu', 'call', 'end', 'menu', 'back'] as const;
type Glyph = (typeof GLYPHS)[number];
const CELL = 96;

/** Simple line symbols, one per cell. */
function drawGlyph(c: CanvasRenderingContext2D, glyph: Glyph) {
  const line = (...points: [number, number][]) => {
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  };
  if (glyph === 'touchBack') line([58, 24], [32, 48], [58, 72]);
  if (glyph === 'touchHome') {
    line([24, 48], [48, 26], [72, 48]);
    line([32, 44], [32, 72], [64, 72], [64, 44]);
  }
  if (glyph === 'touchMenu') for (const y of [32, 48, 64]) line([26, y], [70, y]);
  if (glyph === 'menu') for (const x of [30, 48, 66]) c.fillRect(x - 5, 43, 10, 10);
  if (glyph === 'back') {
    line([64, 64], [64, 42], [34, 42]);
    line([46, 28], [32, 42], [46, 56]);
  }
  if (glyph === 'call' || glyph === 'end') {
    c.save();
    c.translate(48, 48);
    c.rotate(glyph === 'call' ? -Math.PI / 4 : Math.PI);
    c.translate(-48, -48);
    // A handset: a bent grip with an earpiece and a mouthpiece hanging from it.
    c.lineWidth = 11;
    c.beginPath();
    c.arc(48, 78, 38, Math.PI * 1.22, Math.PI * 1.78);
    c.stroke();
    c.lineWidth = 7;
    for (const x of [14, 62]) {
      c.beginPath();
      c.roundRect(x, 46, 20, 18, 6);
      c.fill();
    }
    c.restore();
  }
}

const glyphMaterials = new Map<string, MeshBasicMaterial>();
function glyphMaterial(dark: boolean): MeshBasicMaterial {
  const name = dark ? 'dark' : 'light';
  let m = glyphMaterials.get(name);
  if (m) return m;
  const canvas = document.createElement('canvas');
  canvas.width = CELL * GLYPHS.length;
  canvas.height = CELL;
  const c = canvas.getContext('2d')!;
  c.lineWidth = 7;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  GLYPHS.forEach((glyph) => {
    const colour =
      glyph === 'call' ? '#3fbf5f' : glyph === 'end' ? '#e8483f' : dark ? '#3a3b40' : '#d9dade';
    c.strokeStyle = colour;
    c.fillStyle = colour;
    drawGlyph(c, glyph);
    c.translate(CELL, 0);
  });
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  m = new MeshBasicMaterial({ map, transparent: true, depthWrite: false });
  m.userData.shared = true;
  glyphMaterials.set(name, m);
  return m;
}

function glyphFace(glyph: Glyph, x: number, y: number, z: number, size: number): BufferGeometry {
  const g = loft(
    box(size, size, 0.01, 1),
    [
      { inset: 0, z },
      { inset: 0.001, z },
    ],
    { cap: true },
  );
  const at = g.getAttribute('position');
  const cell = GLYPHS.indexOf(glyph);
  const uv: number[] = [];
  for (let i = 0; i < at.count; i++)
    uv.push((cell + at.getX(i) / size + 0.5) / GLYPHS.length, at.getY(i) / size + 0.5);
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  return g.translate(x, y, 0);
}

function buildFrontParts(design: PhoneDesign, shape: BodyShape): Group {
  const group = new Group();
  const front = frontLayout(design);
  const colour = new Color(design.front.colour);
  const dark = colour.getHSL({ h: 0, s: 0, l: 0 }).l > 0.5;
  const surfaceAt = (x: number, y: number) =>
    shape.frontZ(insetAt(x, y, shape.width, shape.height, shape.radius)) + 0.04;
  const solids: BufferGeometry[] = [];
  const glass: BufferGeometry[] = [];
  const glyphs: BufferGeometry[] = [];

  if (front.earpiece)
    solids.push(...earpiece(front.earpiece, surfaceAt(front.earpiece.x, front.earpiece.y), colour));
  // Cameras in a cutout belong to the screen; these are the ones in the border.
  if (!front.cutout && design.display.cutout === 'none') {
    if (front.selfie) {
      const lens = frontCamera(front.selfie.r, design.front.selfie);
      const { x, y } = front.selfie;
      lens.solids.forEach((g) => solids.push(moved(g, x, y, surfaceAt(x, y))));
      lens.glass.forEach((g) => glass.push(moved(g, x, y, surfaceAt(x, y))));
    }
    for (const { x, y, r } of front.sensors) solids.push(...sensor(x, y, r, surfaceAt(x, y)));
  }
  if (front.light) {
    const { x, y, r } = front.light;
    const lamp = loft(
      circle(r, 16),
      [
        { inset: 0, z: 0 },
        { inset: 0.05, z: 0.02 },
      ],
      { cap: true },
    );
    solids.push(
      part(lamp.translate(x, y, surfaceAt(x, y)), { colour: 0x49e07c, rough: 0.4, light: 1.8 }),
    );
  }
  for (const k of front.keys) {
    const z = surfaceAt(k.x, k.y);
    solids.push(...frontKey(k, z, design, colour, dark));
    const raised = k.kind === 'call' || k.kind === 'end' || k.kind === 'menu' || k.kind === 'back';
    const size = raised ? Math.min(k.height, k.width) * 1.02 : k.height * 1.4;
    if (k.kind !== 'home' && k.kind !== 'pill' && k.kind !== 'ball')
      glyphs.push(glyphFace(k.kind, k.x, k.y, z + (raised ? KEY_RAISE + 0.03 : 0.02), size));
  }

  const parts = assemble(solids, solidParts);
  if (parts) group.add(parts);
  if (glyphs.length) group.add(new Mesh(mergeGeometries(glyphs), glyphMaterial(dark)));
  const shine = assemble(glass, glassParts);
  if (shine) {
    shine.renderOrder = 1;
    group.add(shine);
  }
  return group;
}

/** A front camera with its foot at z = 0. Better cameras show more glass. */
export function frontCamera(
  r: number,
  id: string,
): { solids: BufferGeometry[]; glass: BufferGeometry[] } {
  const { quality } = pick(catalog.selfies, id);
  const well = r * (quality > 40 ? 0.62 : quality > 8 ? 0.52 : 0.42);
  const hole: Opening = {
    x: 0,
    y: 0,
    width: 2 * well,
    height: 2 * well,
    radius: well,
    level: 0.02,
    depth: well,
  };
  const lens = eye(quality > 8 ? 'wide' : 'mono', well, 0, hole, 32);
  const border = loft(
    circle(r, 40),
    [
      { inset: 0, z: 0.02 },
      { inset: r - well * 1.08, z: 0.02 },
      { inset: r - well * 0.99, z: -0.1 },
    ],
    {
      bend: (_x, _y, z) => 0.03 + Math.min(0, z) * 0.05,
    },
  );
  return {
    solids: [part(border, { colour: 0x050506, rough: 0.12 }), ...lens.solids],
    glass: lens.glass,
  };
}

/** A light or face sensor: a dark window that only shows at an angle. */
export function sensor(x: number, y: number, r: number, z: number): BufferGeometry[] {
  const window = loft(
    circle(r, 24),
    [
      { inset: 0, z: 0 },
      { inset: 0.03, z: 0.02 },
    ],
    { cap: true },
  );
  const inner = loft(
    circle(r * 0.55, 20),
    [
      { inset: 0, z: 0.025 },
      { inset: 0.02, z: 0.03 },
    ],
    { cap: true },
  );
  return [
    part(window.translate(x, y, z), { colour: 0x0c0a12, rough: 0.1 }),
    part(inner.translate(x, y, z), { colour: 0x1c1026, rough: 0.2 }),
  ];
}

function earpiece(e: Box, z: number, colour: Color): BufferGeometry[] {
  const ring = box(e.width, e.height, e.radius, 6);
  const hole: Opening = {
    x: 0,
    y: 0,
    width: e.width,
    height: e.height,
    radius: e.radius,
    level: 0.03,
    depth: 0.5,
  };
  const pieces = shaft(ring, 0.5, { colour: 0x2b2b2f, rough: 0.5, light: 0.7 }, hole, {
    colour: 0x3a3b40,
    rough: 0.4,
    metal: 1,
    light: 0.5,
  });
  if (e.height > 0.8) {
    const pitch = 0.42;
    const rows = Math.max(1, Math.floor(e.height / pitch));
    const dots: BufferGeometry[] = [];
    for (let r = 0; r < rows; r++)
      for (let x = -e.width / 2 + pitch; x < e.width / 2 - pitch * 0.6; x += pitch)
        dots.push(
          loft(
            circle(0.14, 6),
            [
              { inset: 0, z: -0.49 },
              { inset: 0.01, z: -0.489 },
            ],
            { cap: true },
          ).translate(x + (r % 2) * pitch * 0.5, (r - (rows - 1) / 2) * pitch, 0),
        );
    pieces.push(part(mergeGeometries(dots), DARK, hole));
    dots.forEach((d) => d.dispose());
  }
  const rim = loft(
    ring,
    [
      { inset: -0.13, z: 0 },
      { inset: 0.02, z: -0.13 },
    ],
    { bend: (_x, _y, h) => 0.045 + h * 0.05 },
  );
  pieces.push(part(rim, { colour: colour.clone().lerp(new Color(0x808088), 0.25), rough: 0.25 }));
  return pieces.map((g) => moved(g, e.x, e.y, z));
}

const KEY_RAISE = 0.55;

function frontKey(
  k: FrontKey,
  z: number,
  design: PhoneDesign,
  colour: Color,
  dark: boolean,
): BufferGeometry[] {
  const shade = (amount: number) =>
    colour.clone().lerp(new Color(dark ? 0x000000 : 0xffffff), amount);
  if (k.kind === 'home') {
    const reads = design.inside.unlock === 'home';
    const ring: Hex | Color = reads ? design.frame.colour : shade(0.22);
    return dish(k.width / 2, 0, ring, shade(0.05), reads).map((g) => moved(g, k.x, k.y, z));
  }
  if (k.kind === 'ball') {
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
      part(rim, { colour: design.frame.colour, rough: 0.2, metal: 1 }),
      ...shaft(circle(well, 40), 1, { colour: 0x1a1a1d, rough: 0.5, light: 0.6 }, hole),
      part(dome(well * 0.86, well * 0.62, 0.05 + well * 0.62, 40), {
        colour: 0xf3f3f6,
        rough: 0.16,
      }),
    ].map((g) => moved(g, k.x, k.y, z));
  }
  if (k.kind.startsWith('touch')) return [];
  const pill = k.kind === 'pill';
  const ring = box(k.width, k.height, k.radius, 8);
  const seam = loft(
    ring,
    [
      { inset: -0.16, z: 0 },
      { inset: 0.05, z: 0 },
    ],
    { bend: () => 0.015 },
  );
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
  const pieces = [
    part(seam, { colour: 0x050506, rough: 0.8, light: 0.5 }),
    part(cap, { colour: shade(pill ? 0.06 : 0.12), rough: 0.22 }),
  ];
  if (pill) {
    const rim = loft(ring, [
      { inset: 0, z: 0 },
      { inset: 0, z: 0.16, sharp: true },
      { inset: 0.26, z: 0.38, sharp: true },
      { inset: 0.44, z: 0.3 },
    ]);
    pieces.push(part(rim, { colour: design.frame.colour, rough: 0.16, metal: 1 }));
  }
  return pieces.map((g) => moved(g, k.x, k.y, z));
}

/**
 * Keys, ports, grilles and everything else set into the frame and the front,
 * seen from the front. It has two parts to move apart with their layers:
 * `frame` and `front`, found with `getObjectByName`.
 */
export function buildDetails(design: PhoneDesign, shape: BodyShape): Group {
  const group = new Group();
  const frame = buildFrameParts(design, shape);
  frame.name = 'frame';
  const front = buildFrontParts(design, shape);
  front.name = 'front';
  return group.add(frame, front);
}

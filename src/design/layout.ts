import { catalog, pick } from './catalog';
import type { Lens } from './catalog/types';
import type { CameraArrangement, CameraHousing, PhoneDesign } from './types';

/**
 * Where everything set into the body goes. The 3D model and the diagrams in the
 * menus both read this, so they always agree.
 *
 * Millimetres, with 0, 0 in the middle of the body and +Y towards the top. Each
 * face is seen from its own side with +X to the right, so something on the left
 * of the back is behind something on the right of the front. Boxes and circles
 * are given by their centre.
 *
 * The helpers that end in `Path` return SVG path data, where +Y points down.
 * Use them with `viewBoxOf(design)`.
 */
export interface Circle {
  x: number;
  y: number;
  r: number;
}
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
}
export interface LensSpot extends Circle {
  id: string;
  type: Lens['type'];
}
/** Raised part around the lenses. */
export interface Plate extends Box {
  /** Radius of each corner: top left, top right, bottom right, bottom left. */
  corners: [number, number, number, number];
  /** Sides that run into the frame instead of ending on the back. */
  joins: { left: boolean; right: boolean; top: boolean };
}
/** Room for a short engraved line. `turn` is in radians, anticlockwise. */
export interface Mark {
  x: number;
  y: number;
  length: number;
  height: number;
  turn: number;
}
export interface CameraLayout {
  /** Same order as the design. `r` is the outside of the metal ring. */
  lenses: LensSpot[];
  flash: Circle | null;
  /** Band of light around the main lens. */
  ringLight: { x: number; y: number; inner: number; outer: number } | null;
  plates: Plate[];
  /** The cover that slides over the lens, standing open beside it. */
  lid: Circle | null;
  /** Dark glass set into a bar, with the lenses behind it. */
  window: Box | null;
  /** Small hole beside the flash. */
  microphone: Circle | null;
  mark: Mark | null;
  /** Fingerprint reader on the back. */
  reader: Circle | null;
  /** Smallest box around the plates, lenses and flash. */
  bounds: Box;
}

/** Size of the ring around a lens whose `ring` is 1. */
const LENS_RADIUS = 6.7;
/** A xenon tube lies behind a window as wide as two of the little lamps. */
const FLASH_RADIUS = { single: 2, dual: 2, xenon: 3 };
const RING_LIGHT = { gap: 0.35, width: 1.5 };
/** Clear space left between the camera and the edge of the back. */
const EDGE = 1.4;

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);

/** Distance to the edge of a rounded box: negative inside, positive outside. */
export function distanceTo(box: Box, x: number, y: number): number {
  const r = Math.min(box.radius, box.width / 2, box.height / 2);
  const qx = Math.abs(x - box.x) - box.width / 2 + r;
  const qy = Math.abs(y - box.y) - box.height / 2 + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

export function bodyBox(design: PhoneDesign): Box {
  const { width, height, radius } = design.body;
  return { x: 0, y: 0, width, height, radius: Math.min(radius, width / 2, height / 2) };
}

function boxAround(items: (Circle | Box)[]): Box {
  const w = (i: Circle | Box) => ('r' in i ? i.r : i.width / 2);
  const h = (i: Circle | Box) => ('r' in i ? i.r : i.height / 2);
  const left = Math.min(...items.map((i) => i.x - w(i)));
  const right = Math.max(...items.map((i) => i.x + w(i)));
  const low = Math.min(...items.map((i) => i.y - h(i)));
  const high = Math.max(...items.map((i) => i.y + h(i)));
  return {
    x: (left + right) / 2,
    y: (low + high) / 2,
    width: right - left,
    height: high - low,
    radius: 0,
  };
}

// ---------------------------------------------------------------------------
// Camera
// ---------------------------------------------------------------------------

type Point = [x: number, y: number];
interface Pattern {
  lenses: Point[];
  flash: Point;
}

const round = (count: number): Point[] =>
  Array.from({ length: count }, (_, i) => {
    const a = Math.PI / 2 - (i / count) * Math.PI * 2;
    return [Math.cos(a), Math.sin(a)];
  });

/**
 * Relative positions for one to five lenses, main lens first. Only the
 * proportions matter: `spread` pulls them as close together as the rings allow.
 */
// prettier-ignore
const PATTERNS: Partial<Record<CameraArrangement, Pattern[]>> = {
  single: [
    { lenses: [[0, 0]], flash: [1, 0] },
    { lenses: [[0, 0], [-0.4, -1]], flash: [0.5, -1] },
    { lenses: [[0, 0], [-0.5, -1], [0.5, -1]], flash: [1, -0.2] },
    { lenses: [[0, 0], [-1, -1], [0, -1.05], [1, -1]], flash: [1, -0.1] },
    { lenses: [[0, 0], [-1.05, -0.35], [-0.5, -1.05], [0.5, -1.05], [1.05, -0.35]], flash: [0.85, 0.65] },
  ],
  square: [
    { lenses: [[0, 0]], flash: [1, 0] },
    { lenses: [[-0.5, 0.5], [-0.5, -0.5]], flash: [0.42, 0.5] },
    { lenses: [[-0.5, 0.5], [-0.5, -0.5], [0.5, 0.5]], flash: [0.5, -0.5] },
    { lenses: [[-0.5, 0.5], [-0.5, -0.5], [0.5, 0.5], [0.5, -0.5]], flash: [0, 0] },
    { lenses: [[0, 0], [-0.75, 0.75], [0.75, 0.75], [0.75, -0.75], [-0.75, -0.75]], flash: [0, 0.8] },
  ],
  triangle: [
    { lenses: [[0, 0]], flash: [0.8, 0.6] },
    { lenses: [[-0.6, 0.6], [-0.6, -0.6]], flash: [0.4, 0] },
    { lenses: [[-0.5, 0.55], [-0.5, -0.55], [0.5, 0]], flash: [0.52, 0.86] },
    { lenses: [[0, 0], [0, 1], [-0.87, -0.5], [0.87, -0.5]], flash: [0.8, 0.5] },
    { lenses: [[-0.5, 0.87], [0.5, 0.87], [-1, 0], [0, 0], [1, 0]], flash: [1.25, 0.9] },
  ],
  diagonal: [
    { lenses: [[0, 0]], flash: [0.72, -0.72] },
    { lenses: [[-0.45, 0.55], [0.45, -0.55]], flash: [0.45, 0.45] },
    { lenses: [[-0.85, 1], [0, 0], [0.85, -1]], flash: [0.75, 0.75] },
    { lenses: [[-0.45, 1.2], [0.45, 0.4], [-0.45, -0.4], [0.45, -1.2]], flash: [0.45, 1.25] },
    { lenses: [[-0.45, 1.6], [0.45, 0.8], [-0.45, 0], [0.45, -0.8], [-0.45, -1.6]], flash: [0.45, 1.65] },
  ],
  ring: [
    { lenses: [[0, 0]], flash: [0, -1] },
    { lenses: round(2), flash: [1, 0] },
    { lenses: round(3), flash: [0, 0] },
    { lenses: round(4), flash: [0, 0] },
    { lenses: round(5), flash: [0, 0] },
  ],
  scattered: [
    { lenses: [[0, 0]], flash: [0.95, 0.5] },
    { lenses: [[-0.5, 0.5], [0.45, -0.45]], flash: [-0.55, -0.6] },
    { lenses: [[-0.5, 0.8], [0.5, 0.2], [-0.4, -0.7]], flash: [0.5, 1.05] },
    { lenses: [[-0.5, 0.8], [0.5, 0.2], [-0.4, -0.65], [0.55, -1]], flash: [0.5, 1.05] },
    { lenses: [[-0.5, 1.2], [0.5, 0.65], [-0.45, -0.1], [0.5, -0.6], [-0.4, -1.3]], flash: [0.5, 1.5] },
  ],
};

/** Scales a pattern until no two circles are closer than `gap`. */
function spread(points: Point[], radii: number[], gap: number): Circle[] {
  let pitch = 0;
  for (let i = 0; i < points.length; i++)
    for (let j = i + 1; j < points.length; j++) {
      const apart = Math.hypot(points[i]![0] - points[j]![0], points[i]![1] - points[j]![1]);
      pitch = Math.max(pitch, (radii[i]! + radii[j]! + gap) / apart);
    }
  return points.map(([x, y], i) => ({ x: x * pitch, y: y * pitch, r: radii[i]! }));
}

/** Circles in a line from left to right, or from the top down. */
function line(radii: number[], gap: number, down: boolean): Circle[] {
  let at = 0;
  return radii.map((r) => {
    const centre = at + r;
    at += r * 2 + gap;
    return down ? { x: 0, y: -centre, r } : { x: centre, y: 0, r };
  });
}

/** Places the lenses and, last in the list, the flash if it has a radius. */
function arrange(
  arrangement: CameraArrangement,
  housing: CameraHousing,
  radii: number[],
  flash: number,
  gap: number,
): Circle[] {
  const pattern = PATTERNS[arrangement]?.[radii.length - 1];
  if (pattern) {
    const points = flash ? [...pattern.lenses, pattern.flash] : pattern.lenses;
    return spread(points, flash ? [...radii, flash] : radii, gap);
  }
  const down = arrangement === 'column';
  const wide = arrangement === 'bar' ? gap * 2 : gap;
  const inLine = housing === 'pill' || housing === 'circle' || !down || radii.length === 1;
  if (!flash || inLine)
    return line(flash ? [...radii, flash] : radii, wide, down && radii.length > 1);
  // Beside a stack, the flash tucks in between the first two lenses.
  const stack = line(radii, wide, true);
  const [a, b] = [stack[0]!, stack[1]!];
  const y = (a.y - a.r + b.y + b.r) / 2;
  const reach = (c: Circle) => Math.sqrt(Math.max(0, (c.r + flash + gap) ** 2 - (c.y - y) ** 2));
  return [...stack, { x: Math.max(reach(a), reach(b)), y, r: flash }];
}

/** Smallest circle around some circles: steps towards whichever sticks out most. */
function circleAround(items: Circle[]): Circle {
  const centre = boxAround(items);
  let { x, y } = centre;
  const reach = (c: Circle) => Math.hypot(c.x - x, c.y - y) + c.r;
  for (let i = 1; i <= 80; i++) {
    const far = items.reduce((a, b) => (reach(b) > reach(a) ? b : a));
    x += (far.x - x) / (i + 1);
    y += (far.y - y) / (i + 1);
  }
  return { x, y, r: Math.max(...items.map(reach)) };
}

const holds = (box: Box, c: Circle, margin: number) =>
  distanceTo(box, c.x, c.y) <= -(c.r + margin) + 1e-6;

/** Rounded box around some circles. `shape` turns its size into a corner radius. */
function boxHolding(
  items: Circle[],
  margin: number,
  corner: (w: number, h: number) => number,
): Box {
  const b = boxAround(items);
  for (let extra = 0; ; extra += 0.4) {
    const width = b.width + 2 * (margin + extra);
    const height = b.height + 2 * (margin + extra);
    const box = { x: b.x, y: b.y, width, height, radius: corner(width, height) };
    if (items.every((c) => holds(box, c, margin))) return box;
  }
}

const plate = (box: Box): Plate => ({
  ...box,
  corners: [box.radius, box.radius, box.radius, box.radius],
  joins: { left: false, right: false, top: false },
});

/** How much further than the lens its cover reaches. */
const LID = 0.7;
/** The cover at the far end of its rail. */
const lidOf = ({ x, y, width, radius }: Plate): Circle => ({
  x: x + width / 2 - radius,
  y,
  r: radius - 0.8,
});

/** Housings that sit on the back by themselves. `bar` and `step` depend on the body. */
function freePlates(
  housing: CameraHousing,
  items: Circle[],
  lensCount: number,
  gap: number,
): Plate[] {
  if (housing === 'pill') return [plate(boxHolding(items, 1.7, (w, h) => Math.min(w, h) / 2))];
  if (housing === 'slider') {
    // The rail is as long as the lens, its flash and the cover that has slid off them.
    const right = boxAround(items);
    const r = items[0]!.r + LID;
    const lid = { x: right.x + right.width / 2 + gap + r, y: items[0]!.y, r };
    return [plate(boxHolding([...items, lid], 0.8, (w, h) => Math.min(w, h) / 2))];
  }
  if (housing === 'squircle')
    return [plate(boxHolding(items, 2.1, (w, h) => Math.min(w, h) * 0.3))];
  if (housing === 'circle') {
    const c = circleAround(items);
    const size = 2 * (c.r + 2.4);
    return [plate({ x: c.x, y: c.y, width: size, height: size, radius: size / 2 })];
  }
  if (housing === 'islands')
    return items.slice(0, lensCount).map(({ x, y, r }) => {
      const radius = r + gap * 0.34;
      return plate({ x, y, width: 2 * radius, height: 2 * radius, radius });
    });
  return [];
}

/** Points around the edge of a box, for checking that it stays inside the body. */
function edgePoints(box: Box): Point[] {
  const points: Point[] = [];
  const cx = box.width / 2 - box.radius;
  const cy = box.height / 2 - box.radius;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2 + Math.PI / 24;
    const c = Math.cos(a);
    const s = Math.sin(a);
    points.push([
      box.x + Math.sign(c) * cx + c * box.radius,
      box.y + Math.sign(s) * cy + s * box.radius,
    ]);
  }
  return points;
}

interface Cluster {
  items: Circle[];
  plates: Plate[];
}
const shifted = <T extends Circle | Box>(i: T, dx: number, dy: number): T => ({
  ...i,
  x: i.x + dx,
  y: i.y + dy,
});

/** Moves a cluster to its place on the back, or returns null when it is too big. */
function settle(
  design: PhoneDesign,
  items: Circle[],
  lensCount: number,
  gap: number,
): Cluster | null {
  const { place } = design.camera;
  const body = bodyBox(design);
  const { width, height, radius } = body;
  // A step in the middle needs some straight top edge to grow out of.
  const housing =
    design.camera.housing === 'step' && place === 'centre' && width - 2 * radius < 20
      ? 'squircle'
      : design.camera.housing;
  const margin = EDGE + design.body.backCurve * 1.6;
  const joined = housing === 'bar' || housing === 'step';
  const padding = housing === 'bar' ? 2.4 : 2.2;
  const plates = freePlates(housing, items, lensCount, gap);
  const all = [...items, ...plates];
  const box = boxAround(all);
  const pad = joined ? padding : 0;
  const w = box.width + 2 * pad;
  const h = box.height + 2 * pad;
  if (w > width - 2 * margin || h > height * 0.8) return null;

  const side = place === 'left' ? -1 : place === 'right' ? 1 : 0;
  // A bar has to clear the round corners of the body, or its ends would poke out.
  const top = housing === 'bar' ? Math.max(6, radius * 0.86 + 1) : place === 'centre' ? 5.5 : 2.6;
  // Slide in from the corner until everything is clear of the body's edge.
  for (let inset = 0; inset < width / 2; inset += 0.4) {
    const free = width / 2 - margin - w / 2;
    const x = side * Math.max(0, free - inset - (housing === 'bar' ? 3 : 1.2));
    const y = height / 2 - margin - top - h / 2 - inset;
    if (y - h / 2 < -height / 2 + margin) return null;
    const move = <T extends Circle | Box>(i: T) => shifted(i, x - box.x, y - box.y);
    const placed = items.map(move);
    const moved = plates.map(move);
    const clear =
      placed.every((c) => holds(body, c, margin)) &&
      moved.every((p) => edgePoints(p).every(([px, py]) => distanceTo(body, px, py) <= -margin));
    if (!clear) continue;
    if (housing === 'bar') return { items: placed, plates: [bar(body, y, h)] };
    if (housing === 'step') {
      const step = corner(body, { x, y, width: w, height: h, radius: 0 }, side);
      return step && { items: placed, plates: [step] };
    }
    return { items: placed, plates: moved };
  }
  return null;
}

/** A shelf from one side of the phone to the other. */
function bar(body: Box, y: number, height: number): Plate {
  return {
    x: 0,
    y,
    width: body.width,
    height,
    radius: 0,
    corners: [0, 0, 0, 0],
    joins: { left: true, right: true, top: false },
  };
}

/** A raised part that shares the top edge of the phone and one of its sides. */
function corner(body: Box, around: Box, side: number): Plate | null {
  const inner = Math.min(7, around.width / 2, around.height / 2);
  // It has to reach past the round corner of the body to meet straight edges.
  const least = side ? body.radius + inner : 0;
  const top = body.height / 2;
  const height = Math.max(top - (around.y - around.height / 2), least);
  const width = Math.max(
    side ? body.width / 2 - side * around.x + around.width / 2 : around.width,
    least,
  );
  if (width > body.width - 2 * (side ? EDGE : body.radius * 0.9)) return null;
  if (height > body.height - 2 * EDGE) return null;
  return {
    x: (side * (body.width - width)) / 2,
    y: top - height / 2,
    width,
    height,
    radius: inner,
    corners: [
      side < 0 ? body.radius : 0,
      side > 0 ? body.radius : 0,
      side > 0 ? 0 : inner,
      side < 0 ? 0 : inner,
    ],
    joins: { left: side < 0, right: side > 0, top: true },
  };
}

/** Space for a line of text on the housing that touches nothing. */
function findMark(plates: Plate[], items: Circle[]): Mark | null {
  const p = plates[0];
  if (!p || plates.length > 1) return null;
  const height = 1.1;
  // Sides that join the frame curve over, so words keep further away from them.
  const edge = (joined: boolean) => (joined ? 4.5 : 1.5);
  const left = p.x - p.width / 2 + edge(p.joins.left);
  const right = p.x + p.width / 2 - edge(p.joins.right);
  const bottom = p.y - p.height / 2 + 1.5;
  const top = p.y + p.height / 2 - edge(p.joins.top);
  const half = { x: (right - left) / 2, y: (top - bottom) / 2 };
  for (const length of [13, 10, 7.5])
    for (const [ax, ay] of [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
      [1, -1],
      [1, 1],
      [-1, -1],
      [-1, 1],
      [0.5, 0],
      [0.5, -0.5],
    ] as const)
      for (const turn of [0, Math.PI / 2]) {
        const [w, h] = turn ? [height, length] : [length, height];
        const x = (left + right) / 2 + ax * Math.max(0, half.x - w / 2);
        const y = (top + bottom) / 2 + ay * Math.max(0, half.y - h / 2);
        const samples = [-1, -0.5, 0, 0.5, 1].flatMap((k) =>
          turn
            ? [
                [x - w / 2, y + (k * h) / 2],
                [x + w / 2, y + (k * h) / 2],
              ]
            : [
                [x + (k * w) / 2, y - h / 2],
                [x + (k * w) / 2, y + h / 2],
              ],
        );
        const free = samples.every(
          ([px, py]) =>
            insidePlate(p, px!, py!) &&
            items.every((c) => Math.hypot(px! - c.x, py! - c.y) > c.r + 0.8),
        );
        if (free) return { x, y, length, height, turn };
      }
  return null;
}

function insidePlate(p: Plate, x: number, y: number): boolean {
  const right = x > p.x;
  const above = y > p.y;
  const radius = p.corners[above ? (right ? 1 : 0) : right ? 2 : 3];
  return distanceTo({ ...p, radius }, x, y) < -1;
}

/** Fully rounded ends if they fit on the shelf, or else a tighter corner. */
function barWindow({ items, plates }: Cluster): Box {
  const tallest = plates[0]!.height - 1.4;
  const fits = [99, 5, 3].map((most) =>
    boxHolding(items, 0.9, (w, h) => Math.min(w / 2, h / 2, most)),
  );
  return fits.find((b) => b.height <= tallest) ?? fits[2]!;
}

/** Close to the flash, in whichever direction is clear. */
function placeMicrophone(design: PhoneDesign, { items, plates }: Cluster): Circle | null {
  const flash = items[design.camera.lenses.length];
  if (!flash) return null;
  const body = bodyBox(design);
  const r = 0.38;
  for (const angle of [0, 180, 270, 90, 315, 225, 45, 135]) {
    const a = (angle * Math.PI) / 180;
    const reach = flash.r + 1.5;
    const spot = { x: flash.x + Math.cos(a) * reach, y: flash.y + Math.sin(a) * reach, r };
    const clear = items.every((c) => Math.hypot(c.x - spot.x, c.y - spot.y) > c.r + r + 0.6);
    const [p] = plates;
    if (
      clear &&
      holds(body, spot, 1.5) &&
      (!p || plates.length > 1 || insidePlate(p, spot.x, spot.y))
    )
      return spot;
  }
  return null;
}

/** Below the camera, on the centre line, where a finger rests. */
function placeReader(design: PhoneDesign, bounds: Box): Circle | null {
  if (design.inside.unlock !== 'rear') return null;
  const body = bodyBox(design);
  const r = Math.min(5.4, body.width * 0.09);
  const nearCentre = Math.abs(bounds.x) - bounds.width / 2 < r + 3;
  const usual = body.height * 0.2;
  const y = nearCentre ? Math.min(usual, bounds.y - bounds.height / 2 - r - 4) : usual;
  const reader = { x: 0, y, r };
  return holds(body, reader, 3) ? reader : null;
}

export function cameraLayout(design: PhoneDesign): CameraLayout {
  const { camera } = design;
  const lenses = camera.lenses.slice(0, 5).map((id) => pick(catalog.lenses, id));
  if (!lenses.length) lenses.push(catalog.lenses[0]!);
  const scale = clamp(camera.scale || 1, 0.5, 1.6);
  const ringLight = camera.flash === 'ring';
  const flash = camera.flash === 'none' || camera.flash === 'ring' ? 0 : FLASH_RADIUS[camera.flash];
  const spacing = { none: 1.8, islands: 3.8, bar: 1.8 }[camera.housing as 'none'] ?? 1.5;
  // `single` keeps one star; the others shrink to go around it.
  const supporting = camera.arrangement === 'single' ? 0.72 : 1;

  for (let fit = 1; fit > 0.04; fit *= 0.965) {
    const size = scale * fit;
    const halo = ringLight ? (RING_LIGHT.gap + RING_LIGHT.width) * size : 0;
    const radii = lenses.map((l, i) => LENS_RADIUS * l.ring * size * (i ? supporting : 1));
    const spaced = radii.map((r, i) => (i ? r : r + halo));
    const flashSize = flash * Math.min(1, 0.55 + 0.45 * size);
    const gap = spacing * Math.min(1, size);
    const items = arrange(camera.arrangement, camera.housing, spaced, flashSize, gap);
    const cluster = settle(design, items, lenses.length, gap);
    if (!cluster) continue;
    const spots = lenses.map((l, i) => ({
      ...cluster.items[i]!,
      r: radii[i]!,
      id: l.id,
      type: l.type,
    }));
    const main = spots[0]!;
    const microphone = placeMicrophone(design, cluster);
    const bounds = boxAround([...cluster.items, ...cluster.plates]);
    return {
      lenses: spots,
      flash: cluster.items[lenses.length] ?? null,
      ringLight: ringLight
        ? { x: main.x, y: main.y, inner: main.r + RING_LIGHT.gap * size, outer: main.r + halo }
        : null,
      plates: cluster.plates,
      lid: camera.housing === 'slider' ? lidOf(cluster.plates[0]!) : null,
      window: camera.housing === 'bar' ? barWindow(cluster) : null,
      microphone,
      mark:
        camera.housing === 'slider'
          ? null
          : findMark(cluster.plates, microphone ? [...cluster.items, microphone] : cluster.items),
      reader: placeReader(design, bounds),
      bounds,
    };
  }
  // Only a damaged design gets here: no real body is too small for a pin-sized lens.
  const nothing = { x: 0, y: 0, width: 0, height: 0, radius: 0 };
  return {
    lenses: [],
    flash: null,
    ringLight: null,
    plates: [],
    lid: null,
    window: null,
    microphone: null,
    mark: null,
    reader: null,
    bounds: nothing,
  };
}

// ---------------------------------------------------------------------------
// Front
// ---------------------------------------------------------------------------

export interface FrontKey extends Box {
  kind:
    | 'home'
    | 'pill'
    | 'ball'
    | 'call'
    | 'menu'
    | 'back'
    | 'end'
    | 'touchBack'
    | 'touchHome'
    | 'touchMenu'
    | 'arrows'
    | 'letter';
  /** The letter on it, or what a wider key does. */
  cap?: string;
}
export interface FrontLayout {
  /** The lit area. */
  screen: Box;
  /** Notch, hole or pill. The exact outline comes from `cutoutPath`. */
  cutout: Box | null;
  /** Front camera, if there is one and it has somewhere to go. */
  selfie: Circle | null;
  /** Parts that see or measure: face scanner, light sensor. */
  sensors: Circle[];
  earpiece: Box | null;
  /** Small light for missed calls. */
  light: Circle | null;
  keys: FrontKey[];
}

/** Half the width of the body at a height. */
function halfWidthAt(body: Box, y: number): number {
  const into = Math.abs(y) - (body.height / 2 - body.radius);
  if (into <= 0) return body.width / 2;
  return body.width / 2 - body.radius + Math.sqrt(Math.max(0, body.radius ** 2 - into ** 2));
}

/**
 * How far the frame comes in over the front before the glass starts. Rounded
 * frames wrap over the edge. A test checks this against the 3D body.
 */
export function frameLip(design: PhoneDesign): number {
  const { profile, thickness } = design.body;
  if (design.display.curve > 0.02) return 0.15;
  return { flat: 0.55, bevel: 0.55, chamfer: 0.75, round: thickness * 0.42, waterfall: 0.35 }[
    profile
  ];
}

/** Borders as built: never so thin that the picture would run onto the frame. */
function borders(design: PhoneDesign) {
  const { bezelSide, bezelTop, bezelBottom } = design.display;
  const lip = frameLip(design);
  const least = lip + 0.4;
  return {
    lip,
    side: Math.max(bezelSide, least),
    top: Math.max(bezelTop, least),
    bottom: Math.max(bezelBottom, least),
  };
}

export function screenBox(design: PhoneDesign): Box {
  const { width, height, radius } = bodyBox(design);
  const { side, top, bottom } = borders(design);
  const w = Math.max(10, width - 2 * side);
  const h = Math.max(10, height - top - bottom);
  const old = top > 6 || bottom > 6;
  const r = old ? 0.4 : Math.max(0.5, radius - Math.max(side, Math.min(top, bottom)));
  return { x: 0, y: (bottom - top) / 2, width: w, height: h, radius: Math.min(r, w / 2, h / 2) };
}

/** The front glass, inside the frame. */
function glassBox(design: PhoneDesign): Box {
  const { width, height, radius } = bodyBox(design);
  const lip = frameLip(design);
  return {
    x: 0,
    y: 0,
    width: width - 2 * lip,
    height: height - 2 * lip,
    radius: Math.max(0, radius - lip),
  };
}

function cutoutBox(design: PhoneDesign, screen: Box): Box | null {
  const top = screen.y + screen.height / 2;
  const small = Math.min(1, screen.width / 60, (screen.width - 1.2 * screen.radius) / 35);
  const box = (width: number, height: number, down: number, x = 0): Box => ({
    x,
    y: top - down * small - (height * small) / 2,
    width: width * small,
    height: height * small,
    radius: (Math.min(width, height) * small) / 2,
  });
  // A hole in the corner starts at the side and moves in until it clears the curve.
  const corner = (dir: 1 | -1): Box => {
    for (let x = screen.width / 2 - 4.8 * small; ; x -= 0.2) {
      const hole = box(4.4, 4.4, 2.6, dir * x);
      if (x <= 0 || distanceTo(screen, hole.x, hole.y) <= -(hole.radius + 2 * small)) return hole;
    }
  };
  switch (design.display.cutout) {
    case 'notch':
      return { ...box(35, 5.4, 0), radius: 3 * small };
    case 'smallNotch':
      return { ...box(26, 5, 0), radius: 2.8 * small };
    case 'teardrop':
      return box(5.4, 6, 0);
    case 'punchLeft':
      return corner(-1);
    case 'punchCentre':
      return box(4.2, 4.2, 2.4);
    case 'punchRight':
      return corner(1);
    case 'pill':
      return box(20.5, 5.6, 2.5);
    default:
      return null;
  }
}

/**
 * Lower edge of a notch from left to right, or null for other cutouts. The
 * first and last points lie on the top edge of the screen.
 */
export function notchEdge(design: PhoneDesign): Point[] | null {
  const { cutout } = design.display;
  if (cutout !== 'notch' && cutout !== 'smallNotch' && cutout !== 'teardrop') return null;
  const screen = screenBox(design);
  const c = cutoutBox(design, screen)!;
  const top = screen.y + screen.height / 2;
  const half = c.width / 2;
  const low = c.y - c.height / 2;
  const steps = 10;
  const turn = (i: number) => (i / steps) * (Math.PI / 2);
  const right: Point[] = [];
  if (cutout === 'teardrop') {
    // Round tip first, then one smooth sweep out to the edge of the screen.
    const cy = low + c.radius;
    const lean = Math.PI * 0.06;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * (Math.PI / 2 - lean);
      right.push([Math.sin(a) * c.radius, cy - Math.cos(a) * c.radius]);
    }
    const [x0, y0] = right[right.length - 1]!;
    const x1 = half * 2.1;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const u = 1 - t;
      const mix = (p0: number, p1: number, p2: number, p3: number) =>
        u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
      right.push([
        mix(x0, x0 + 0.25 * half, x0 + 0.3 * half, x1),
        mix(y0, y0 + 0.55 * (top - y0), top, top),
      ]);
    }
  } else {
    const s = Math.min(1.5, c.height * 0.3);
    const r = c.radius;
    for (let i = 0; i <= steps; i++)
      right.push([half - r + Math.sin(turn(i)) * r, low + r - Math.cos(turn(i)) * r]);
    for (let i = 0; i <= steps; i++)
      right.push([half + s - Math.cos(turn(i)) * s, top - s + Math.sin(turn(i)) * s]);
  }
  const left = right.map(([x, y]): Point => [-x, y]).reverse();
  return [...left, ...right].map(([x, y]) => [c.x + x, y]);
}

/** Outline of the cutout. Empty when there is none. */
export function cutoutPath(design: PhoneDesign): string {
  const edge = notchEdge(design);
  if (edge) {
    const above = edge[0]![1] + 1;
    const points = [[edge[0]![0], above], ...edge, [edge[edge.length - 1]![0], above]];
    return `M${points.map(([x, y]) => `${x!.toFixed(3)} ${(-y!).toFixed(3)}`).join('L')}Z`;
  }
  const c = cutoutBox(design, screenBox(design));
  return c ? boxPath(c) : '';
}

/** The rows of letters on a full keyboard, from the screen down. */
const ROWS = ['QWERTYUIOP', 'ASDFGHJKL⌫', '⇧ZXCVBNM.↵'];
/** Between two keys, in mm. Thumbs find the edges by themselves. */
const APART = 0.7;

/** Call keys, three rows of letters and a space bar, each row as wide as the phone is there. */
function keyboard(glass: Box, room: number): FrontKey[] {
  const tall = (room - 4 * APART) / 5;
  if (tall < 2) return [];
  const top = -glass.height / 2 + 0.9 + room;
  const lineOf = (line: number) => {
    const y = top - tall / 2 - line * (tall + APART);
    // Below, the round corners leave less than a whole row.
    const across = 2 * (halfWidthAt(glass, y - tall / 2) - 1.4);
    return { y, across };
  };
  const keyAt = (line: number, x: number, width: number, over: Partial<FrontKey>): FrontKey => ({
    kind: 'letter',
    x,
    y: lineOf(line).y,
    width,
    height: tall,
    radius: Math.min(1.1, tall * 0.28),
    ...over,
  });
  const calls = (lineOf(0).across - 3 * APART) / 4;
  // The last row of letters is the nearest to the corners, and the others stand in line with it.
  const widest = lineOf(ROWS.length).across;
  const letters = ROWS.flatMap((caps, i) => {
    const width = (widest - 9 * APART) / 10;
    return [...caps].map((cap, at) => keyAt(i + 1, (at - 4.5) * (width + APART), width, { cap }));
  });
  return [
    ...(['call', 'menu', 'back', 'end'] as const).map((kind, i) =>
      keyAt(0, (i - 1.5) * (calls + APART), calls, { kind }),
    ),
    ...letters,
    keyAt(4, 0, Math.min(lineOf(4).across, widest * 0.52), {}),
  ];
}

function frontKeys(design: PhoneDesign, glass: Box): FrontKey[] {
  const { bottom, lip } = borders(design);
  const deep = bottom - lip;
  const y = -glass.height / 2 + deep / 2;
  const room = deep - 1.8;
  if (room < 1.4) return [];
  const row = 2 * (halfWidthAt(glass, y - Math.min(room, 8) / 2) - 1.4);
  const key = (
    kind: FrontKey['kind'],
    x: number,
    width: number,
    height: number,
    radius = Math.min(width, height) / 2,
  ) => ({
    kind,
    x,
    y,
    width,
    height,
    radius,
  });
  switch (design.front.button) {
    case 'round': {
      const size = Math.min(11.4, room, row);
      return [key('home', 0, size, size)];
    }
    case 'pill': {
      const height = Math.min(4.8, room);
      return [key('pill', 0, Math.min(height * 3.1, row), height)];
    }
    case 'touch': {
      const size = Math.min(4.6, room, row / 6);
      const step = Math.min(row * 0.34, 22);
      return [
        key('touchBack', -step, size, size),
        key('touchHome', 0, size, size),
        key('touchMenu', step, size, size),
      ];
    }
    case 'trackball': {
      const size = Math.min(8.4, room, row / 5);
      const wide = (row - size) / 2 - 2.4;
      const tall = Math.min(size * 0.72, 6);
      const x = size / 2 + 1.6 + wide / 4 + 0.2;
      const small = wide / 2 - 0.6;
      const outer = x + small + 1;
      if (small < 3) return [key('ball', 0, size, size)];
      return [
        key('call', -outer, small, tall, 1.2),
        key('back', -x, small, tall, 1.2),
        key('ball', 0, size, size),
        key('menu', x, small, tall, 1.2),
        key('end', outer, small, tall, 1.2),
      ];
    }
    case 'arrows': {
      const size = Math.min(12.4, room, row / 3);
      const wide = (row - size) / 2 - 1.4;
      const tall = Math.min(5.2, room);
      const x = (size + wide) / 2 + 1.4;
      if (wide < 4) return [key('arrows', 0, size, size)];
      return [
        key('call', -x, wide, tall, 1.4),
        key('arrows', 0, size, size),
        key('end', x, wide, tall, 1.4),
      ];
    }
    case 'letters':
      return keyboard(glass, room);
    case 'keys': {
      const width = (row - 3 * 1.1) / 4;
      if (width < 2) return [];
      const height = Math.min(7.6, room, width * 0.75);
      return (['call', 'menu', 'back', 'end'] as const).map((kind, i) =>
        key(kind, (i - 1.5) * (width + 1.1), width, height, Math.min(1.8, height / 2)),
      );
    }
    default:
      return [];
  }
}

export function frontLayout(design: PhoneDesign): FrontLayout {
  const glass = glassBox(design);
  const screen = screenBox(design);
  const cutout = cutoutBox(design, screen);
  const { bottom, lip, top: border } = borders(design);
  const deep = border - lip;
  const kind = design.display.cutout;
  const camera = design.front.selfie !== 'none';
  const face = design.inside.unlock === 'face' || design.inside.unlock === 'faceAndUnder';
  const keys = frontKeys(design, glass);
  const top = glass.height / 2;
  const lit = screen.y + screen.height / 2;
  const slit: Box = {
    x: 0,
    y: top - Math.min(deep * 0.45, 0.8),
    width: Math.min(11, glass.width * 0.2),
    height: Math.min(0.5, deep * 0.4),
    radius: 0.25,
  };
  const spots: Omit<FrontLayout, 'screen' | 'cutout' | 'keys'> = {
    selfie: null,
    sensors: [],
    earpiece: deep > 0.35 ? slit : null,
    light: null,
  };

  if (cutout && (kind === 'notch' || kind === 'smallNotch')) {
    const w = cutout.width;
    const y = cutout.y - cutout.height * 0.02;
    const r = cutout.height * 0.27;
    if (kind === 'notch') {
      spots.earpiece = {
        x: 0,
        y: lit - cutout.height * 0.36,
        width: w * 0.24,
        height: 0.9,
        radius: 0.45,
      };
      if (camera) spots.selfie = { x: w * 0.25, y, r };
      spots.sensors = [{ x: -w * 0.25, y, r: r * 0.6 }];
      if (face) spots.sensors.push({ x: -w * 0.38, y, r: r * 0.9 }, { x: w * 0.39, y, r: r * 0.7 });
    } else {
      if (camera) spots.selfie = { x: -w * 0.28, y, r };
      if (face)
        spots.sensors = [
          { x: w * 0.28, y, r },
          { x: w * 0.12, y, r: r * 0.6 },
        ];
      else spots.sensors = [{ x: w * 0.28, y, r: r * 0.6 }];
    }
  } else if (cutout && kind === 'pill') {
    const r = cutout.height * 0.3;
    const end = cutout.width / 2 - cutout.radius;
    if (camera) spots.selfie = { x: end, y: cutout.y, r };
    spots.sensors = face
      ? [
          { x: -end, y: cutout.y, r },
          { x: -end * 0.35, y: cutout.y, r: r * 0.55 },
        ]
      : [{ x: -end, y: cutout.y, r: r * 0.6 }];
  } else if (cutout) {
    const y = kind === 'teardrop' ? cutout.y - cutout.height / 2 + cutout.radius : cutout.y;
    if (camera) spots.selfie = { x: cutout.x, y, r: cutout.radius * 0.72 };
  } else if (kind === 'under') {
    const r = Math.min(1.9, screen.width * 0.03);
    if (camera) spots.selfie = { x: 0, y: lit - 3 - r, r };
  } else if (deep >= 2.2) {
    borderParts(glass, deep, spots, camera, face);
  } else if (camera && bottom - lip >= 3.6 && !keys.length) {
    const r = Math.min(1.6, (bottom - lip) * 0.28);
    spots.selfie = { x: -screen.width * 0.26, y: -top + (bottom - lip) / 2, r };
  }
  return { screen, cutout, keys, ...spots };
}

/** Speaker, camera, sensors and light across the border above the screen. */
function borderParts(
  glass: Box,
  deep: number,
  spots: Omit<FrontLayout, 'screen' | 'cutout' | 'keys'>,
  camera: boolean,
  face: boolean,
) {
  const y = glass.height / 2 - deep * 0.52;
  const tall = Math.min(1.7, deep * 0.2);
  const earpiece = {
    x: 0,
    y,
    width: Math.min(12, glass.width * 0.2),
    height: tall,
    radius: tall / 2,
  };
  spots.earpiece = earpiece;
  const r = Math.min(1.75, deep * 0.24);
  const reach = halfWidthAt(glass, y + r) - 1.5;
  const step = Math.min(3.6, (reach - earpiece.width / 2) / 4);
  const from = earpiece.width / 2 + step * 0.4;
  const size = Math.min(r, step * 0.42);
  if (camera) spots.selfie = { x: -(from + step), y, r: Math.min(r, step * 0.8) };
  spots.sensors = [
    { x: from + step * 0.7, y, r: size * 0.55 },
    { x: from + step * 1.4, y, r: size * 0.4 },
  ];
  if (face)
    spots.sensors.push(
      { x: from + step * 2.4, y, r: size },
      { x: -(from + step * 2.5), y, r: size * 0.8 },
    );
  spots.light = { x: from + step * 3.4, y, r: size * 0.32 };
}

// ---------------------------------------------------------------------------
// Edges
// ---------------------------------------------------------------------------

export type Side = 'left' | 'right' | 'top' | 'bottom';
export type EdgeKind =
  | 'power'
  | 'volumeUp'
  | 'volumeDown'
  | 'mute'
  | 'action'
  | 'camera'
  | 'tray'
  | 'card'
  | 'port'
  | 'headphone'
  | 'grille'
  | 'microphone'
  | 'stylus'
  | 'infrared'
  | 'antenna';
export interface EdgePart {
  kind: EdgeKind;
  /** Side of the phone as seen from the front. */
  side: Side;
  /** Middle of the part: X on the top and bottom, Y on the sides. */
  at: number;
  length: number;
  /** Size across the thickness of the phone. */
  width: number;
}
export interface EdgeLayout {
  parts: EdgePart[];
  /** Parts the design asks for that this body has no room for. */
  missing: EdgeKind[];
}

interface Request {
  kind: EdgeKind;
  /** Where it would like to be, as a share of the straight run: -1 to 1. */
  want: number;
  length: number;
  width: number;
}

const PORTS = {
  reversible: { length: 9.2, width: 3.4 },
  micro: { length: 7.6, width: 2.7 },
  mini: { length: 8, width: 4 },
  barrel: { length: 3.8, width: 3.8 },
  magnetic: { length: 11.5, width: 3 },
} as const;
const GRILLES = {
  dots: { length: 13.4, width: 1.25 },
  slots: { length: 14, width: 1.3 },
  mesh: { length: 12.5, width: 2 },
  single: { length: 15, width: 1.7 },
} as const;

/** Length of an edge that is straight enough to carry parts, either side of the middle. */
export function straightRun(design: PhoneDesign, side: Side): number {
  const { width, height, radius } = bodyBox(design);
  return (side === 'left' || side === 'right' ? height : width) / 2 - radius * 0.8 - 0.6;
}

/** Finds the free place nearest to the one asked for. */
function fitIn(run: number, taken: EdgePart[], r: Request, space: number): number | null {
  const half = r.length / 2;
  if (half > run) return null;
  const want = clamp(r.want * run, -run + half, run - half);
  const clear = (at: number) =>
    Math.abs(at) + half <= run + 1e-6 &&
    taken.every((t) => Math.abs(t.at - at) >= half + t.length / 2 + space - 1e-6);
  const options = [
    want,
    ...taken.flatMap((t) => [-1, 1].map((d) => t.at + d * (half + t.length / 2 + space))),
  ];
  const free = options.filter(clear).sort((a, b) => Math.abs(a - want) - Math.abs(b - want));
  return free[0] ?? null;
}

/** Places parts in order of importance. If one has no room, tries again with all of them smaller. */
function fill(design: PhoneDesign, side: Side, requests: Request[]): EdgeLayout {
  const run = straightRun(design, side);
  let best: EdgeLayout = { parts: [], missing: [] };
  let reached = -1;
  for (const scale of [1, 0.86, 0.74, 0.62]) {
    const parts: EdgePart[] = [];
    const missing: EdgeKind[] = [];
    for (const r of requests) {
      const sized = { ...r, length: r.length * scale };
      const at = fitIn(run, parts, sized, r.kind === 'antenna' ? 0.8 : 1.4);
      if (at === null) missing.push(r.kind);
      else
        parts.push({
          kind: r.kind,
          side,
          at,
          length: sized.length,
          width: r.width * Math.max(scale, 0.8),
        });
    }
    if (!missing.length) return { parts, missing };
    // The size that gets furthest down the list wins, so a port beats a decoration.
    const first = requests.findIndex((r) => missing.includes(r.kind));
    if (first > reached) {
      best = { parts, missing };
      reached = first;
    }
  }
  return best;
}

export function edgeLayout(design: PhoneDesign): EdgeLayout {
  const { details, inside, body } = design;
  const across = (w: number) => Math.min(w, body.thickness * 0.6);
  const ask = (kind: EdgeKind, want: number, length: number, width: number): Request => ({
    kind,
    want,
    length,
    width: across(width),
  });
  const socket = across(3.5) + 1.6;
  const lines = details.antennaLines
    ? [ask('antenna', 0.96, 1, 1), ask('antenna', -0.96, 1, 1)]
    : [];

  const bottom: Request[] = [];
  if (details.port !== 'none') {
    const size = PORTS[details.port];
    const shrink = across(size.width) / size.width;
    // Round sockets have to stay round.
    bottom.push(
      ask('port', 0, details.port === 'barrel' ? size.length * shrink : size.length, size.width),
    );
  }
  const grille = GRILLES[details.grille];
  // A loud one needs a wider mouth.
  const mouth = grille.length * (inside.speakers === 'loud' ? 1.25 : 1);
  bottom.push(ask('grille', 0.62, mouth, grille.width));
  if (details.headphone)
    bottom.push({ kind: 'headphone', want: -0.5, length: socket, width: socket });
  if (details.stylus) bottom.push(ask('stylus', -0.94, 6.4, 5));
  if (inside.speakers === 'quad' && !details.headphone)
    bottom.push(ask('grille', -0.62, grille.length, grille.width));
  bottom.push(ask('microphone', -0.3, 1, 1), ...lines);

  const top: Request[] = [];
  if (inside.speakers === 'quad') top.push(ask('grille', 0.4, grille.length, grille.width));
  if (inside.infrared) top.push(ask('infrared', -0.3, 2, 2));
  top.push(ask('microphone', -0.55, 1, 1), ...lines);

  const right = [ask('power', 0.4, 11, 2.5)];
  const { sideKey } = details;
  if (sideKey === 'camera' || sideKey === 'both') right.push(ask('camera', -0.5, 9, 2.4));
  const left = [ask('volumeUp', 0.44, 9.5, 2.5), ask('volumeDown', 0.25, 9.5, 2.5)];
  if (sideKey === 'mute') left.push(ask('mute', 0.66, 5.4, 2.5));
  if (sideKey === 'action' || sideKey === 'both') left.push(ask('action', 0.66, 5.6, 2.5));
  if (details.simTray) left.push(ask('tray', -0.25, 15, 2.6));
  if (details.cardSlot) right.push(ask('card', -0.12, 12.5, 2));

  const sides = [
    fill(design, 'bottom', bottom),
    fill(design, 'top', top),
    fill(design, 'right', [...right, ...lines]),
    fill(design, 'left', [...left, ...lines]),
  ];
  // With no room beside the port, the headphone socket goes to the other end.
  if (sides[0]!.missing.includes('headphone')) {
    sides[0]!.missing = sides[0]!.missing.filter((k) => k !== 'headphone');
    sides[1] = fill(design, 'top', [
      { kind: 'headphone', want: -0.5, length: socket, width: socket },
      ...top,
    ]);
  }
  return { parts: sides.flatMap((s) => s.parts), missing: sides.flatMap((s) => s.missing) };
}

// ---------------------------------------------------------------------------
// Diagrams
// ---------------------------------------------------------------------------

/** `viewBox` for a drawing of either face, with room for a line around it. */
export function viewBoxOf(design: PhoneDesign, margin = 1): string {
  const { width, height } = design.body;
  return [-width / 2 - margin, -height / 2 - margin, width + 2 * margin, height + 2 * margin].join(
    ' ',
  );
}

/** A box with its own radius at each corner: top left, top right, bottom right, bottom left. */
export function boxPath(b: Box, corners?: Plate['corners']): string {
  const n = (v: number) => v.toFixed(3);
  const [tl, tr, br, bl] = corners ?? [b.radius, b.radius, b.radius, b.radius];
  const [left, right] = [b.x - b.width / 2, b.x + b.width / 2];
  const [top, low] = [-b.y - b.height / 2, -b.y + b.height / 2];
  const turn = (r: number, x: number, y: number) => `A${n(r)} ${n(r)} 0 0 1 ${n(x)} ${n(y)}`;
  return [
    `M${n(left + tl)} ${n(top)}H${n(right - tr)}${turn(tr, right, top + tr)}`,
    `V${n(low - br)}${turn(br, right - br, low)}`,
    `H${n(left + bl)}${turn(bl, left, low - bl)}V${n(top + tl)}${turn(tl, left + tl, top)}Z`,
  ].join('');
}

export const platePath = (p: Plate): string => boxPath(p, p.corners);
export const bodyPath = (design: PhoneDesign): string => boxPath(bodyBox(design));

import { Group, Mesh, type MeshStandardMaterial, type Object3D } from 'three';
import { catalog, pick } from '../../design/catalog';
import type { Lens } from '../../design/catalog/types';
import { figures } from '../../design/engineering';
import { cameraLayout, edgeLayout, frontLayout } from '../../design/layout';
import type { PhoneDesign } from '../../design/types';
import { outline } from '../solid';
import {
  around,
  Atlas,
  Batch,
  type Board,
  buildBoard,
  circle,
  corners,
  dice,
  era,
  fit,
  FONT,
  grown,
  type Ink,
  overlaps,
  paintBoard,
  paintChips,
  paintParts,
  planBoard,
  type Point,
  type Rect,
  settle,
  skin,
  type Skin,
  soften,
  TILES,
  type Triple,
} from './board';
import { type BodyShape, insetAt } from './shape';

/**
 * The inside of the phone. A plan is worked out first, flat, as seen from
 * behind: nothing may share the same place. Then each layer is built as one
 * mesh, and `setApart` slides the layers out along the depth of the phone.
 */
export interface Inside {
  group: Group;
  /** Front to back. `away` is how far each moves along Z in mm: below 0, towards the back. */
  layers: { object: Object3D; away: number }[];
  setApart(t: number): void;
}

/** Room taken by the frame around the edge. */
const WALL = 2.4;
const PLATE = 0.45;
const COVER = 0.7;

interface Camera extends Rect {
  lens: Lens;
  /** Middle and size of the hole in the back. */
  hole: { x: number; y: number; r: number };
}

interface Plan {
  design: PhoneDesign;
  /** Inner outline of the frame. */
  cavity: Rect & { r: number };
  /** Rear face of the midframe, where the parts stand. */
  base: number;
  /** The same with the cooling on it. */
  deck: number;
  /** Depth reached by the inside of the back cover, this far in from the frame. */
  ceiling(margin: number): number;
  inset(p: Point): number;
  tuck(p: Point): Point;
  cameras: Camera[];
  flash: { x: number; y: number; r: number } | null;
  battery: { cells: Rect[]; all: Rect; thick: number; removable: boolean };
  main: Board;
  sub: Board | null;
  /** Face of the boards, their thickness and the height scale of what stands on them. */
  board: { z: number; thick: number; tall: number };
  speakers: Rect[];
  motor: Rect | null;
  port: Rect | null;
  socket: Rect | null;
  silo: Rect | null;
  fan: Rect | null;
  coil: { x: number; y: number; r: number } | null;
  /** Loop for contactless payments, when there is no charging coil to share a film with. */
  loop: Rect | null;
}

const clamp = (v: number, low: number, high: number) => Math.min(Math.max(v, low), high);
const bottomOf = (r: Rect) => r.y - r.h / 2;
const topOf = (r: Rect) => r.y + r.h / 2;
const span = (left: number, right: number, bottom: number, top: number): Rect => ({
  x: (left + right) / 2,
  y: (bottom + top) / 2,
  w: right - left,
  h: top - bottom,
});

/* -------------------------------------------------------------------- plan */

/** Squares behind the lenses, as large as their neighbours and the frame allow. */
function planCameras(design: PhoneDesign, cavity: Rect, inset: Plan['inset']): Camera[] {
  const spots = cameraLayout(design).lenses;
  const sides = spots.map((a) => {
    let side = a.r * 1.86;
    for (const b of spots) {
      if (b === a) continue;
      const gap = Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
      side = Math.min(side, (gap * 2 * a.r) / (a.r + b.r) - 0.5);
    }
    while (side > 3 && corners({ ...a, w: side, h: side }).some((p) => inset(p) < 0)) side *= 0.96;
    return side;
  });
  const squares = spots.map((s, i) => ({ x: s.x, y: s.y, w: sides[i]!, h: sides[i]! }));
  return spots.map((s, i) => {
    const lens = pick(catalog.lenses, s.id);
    const square = squares[i]!;
    const others = squares.filter((_, j) => j !== i);
    const body = lens.type === 'periscope' ? folded(square, others, cavity, inset) : square;
    return { ...body, lens, hole: { x: s.x, y: s.y, r: s.r } };
  });
}

/** A periscope lies on its side, so it needs a long free strip next to its window. */
function folded(square: Rect, others: Rect[], cavity: Rect, inset: Plan['inset']): Rect {
  const long = square.w * 1.15;
  const inward = square.x > cavity.x ? -1 : 1;
  const options = [
    [inward, 0],
    [0, -1],
    [-inward, 0],
    [0, 1],
  ].map(([dx, dy]) => ({
    x: square.x + (dx! * long) / 2,
    y: square.y + (dy! * long) / 2,
    w: square.w + Math.abs(dx!) * long,
    h: square.h + Math.abs(dy!) * long,
  }));
  const free = (r: Rect) =>
    corners(r).every((p) => inset(p) > 0.4) && !others.some((o) => overlaps(o, r, 0.3));
  return options.find(free) ?? square;
}

/** Joins cut-outs that are close together and runs them to the edge when they nearly touch it. */
function tidyCuts(rects: Rect[], cavity: Rect): Rect[] {
  const all = rects.map((r) => grown(r, 0.7));
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++)
      if (overlaps(all[i]!, all[j]!, 3)) {
        all[i] = around([all[i]!, all[j]!]);
        all.splice(j, 1);
        j = i;
      }
  const near = 5;
  return all.map((r) => {
    const [l, t] = [cavity.x - cavity.w / 2, topOf(cavity)];
    const right = cavity.x + cavity.w / 2;
    return span(
      r.x - r.w / 2 - l < near ? l - 1 : r.x - r.w / 2,
      right - r.x - r.w / 2 < near ? right + 1 : r.x + r.w / 2,
      bottomOf(r),
      t - topOf(r) < near ? t + 1 : topOf(r),
    );
  });
}

/** Free stretches along the bottom, left to right. */
function gaps(from: number, to: number, taken: Rect[]): [number, number][] {
  const free: [number, number][] = [];
  let at = from;
  for (const r of [...taken].sort((a, b) => a.x - b.x)) {
    free.push([at, r.x - r.w / 2 - 0.8]);
    at = Math.max(at, r.x + r.w / 2 + 0.8);
  }
  free.push([at, to]);
  return free.filter(([a, b]) => b - a > 5);
}

/** Port, socket, loudspeakers and motor share the strip along the bottom. */
function planBottom(design: PhoneDesign, cavity: Plan['cavity'], silo: Rect | null, tall: number) {
  const parts = edgeLayout(design).parts.filter((p) => p.side === 'bottom');
  const floor = bottomOf(cavity);
  const find = (kind: string) => parts.find((p) => p.kind === kind);
  const at = (kind: string, extra: number, high: number): Rect | null => {
    const p = find(kind);
    return p ? { x: -p.at, y: floor + high / 2, w: p.length + extra, h: high } : null;
  };
  const port = at('port', 1.4, 7.4);
  const socket = at('headphone', 1.4, Math.min(13, tall - 1));
  const taken = [port, socket, silo].filter((r) => r !== null);
  let free = gaps(-cavity.w / 2, cavity.w / 2, taken);
  const speakers = parts
    .filter((p) => p.kind === 'grille')
    .flatMap((p) => {
      const home = free.reduce<[number, number] | null>(
        (best, g) => (!best || distance(g, -p.at) < distance(best, -p.at) ? g : best),
        null,
      );
      if (!home) return [];
      free = free.filter((g) => g !== home);
      // One box never needs the whole strip, and the motor may need a place too.
      const wide = home[1] - home[0];
      const motorNeedsRoom = !free.length && design.inside.haptics !== 'none' && wide > 24;
      const [a, b] = wide > 32 || motorNeedsRoom ? split(home, -p.at) : [home, null];
      if (b) free.push(b);
      return [span(a[0], a[1], floor, floor + tall - 1.4)];
    });
  const room = free.sort((a, b) => b[1] - b[0] - (a[1] - a[0]))[0];
  return {
    port,
    socket,
    speakers,
    motor: room ? planMotor(design, room, cavity, floor, tall) : null,
  };
}

const distance = ([a, b]: [number, number], x: number) => Math.max(a - x, x - b, 0);
/** Keeps the side nearer `x` and hands back the rest. */
function split([a, b]: [number, number], x: number): [[number, number], [number, number]] {
  const keep = Math.min((b - a) * 0.6, 28);
  return x < (a + b) / 2
    ? [
        [a, a + keep - 0.4],
        [a + keep + 0.4, b],
      ]
    : [
        [b - keep + 0.4, b],
        [a, b - keep - 0.4],
      ];
}

function planMotor(
  design: PhoneDesign,
  [from, to]: [number, number],
  cavity: Plan['cavity'],
  floor: number,
  tall: number,
): Rect | null {
  const { haptics } = design.inside;
  if (haptics === 'none') return null;
  const size = haptics === 'precise' ? [Math.min(to - from - 1, 21), 8.4] : [9.4, 9.4];
  const area = span(from, to, floor, floor + tall - 1);
  const inside = (r: Rect) =>
    corners(r).every((p) => insetAt(p.x, p.y, cavity.w, cavity.h, cavity.r) > 0.4);
  const middle = (r: Rect) => Math.hypot(r.x - area.x, r.y - area.y);
  const [w, h] = [Math.min(size[0]!, area.w), size[1]!];
  return settle(w, h, area, inside, middle) ?? settle(w * 0.7, h * 0.8, area, inside, middle);
}

/**
 * Battery and board share what is left. The battery keeps its real volume if it
 * can, either below the cameras or next to a tall row of them.
 */
function planBattery(space: Space, room: Rect, cuts: Rect[]) {
  const { design } = space;
  const { old } = era(design);
  const volume = figures(design).space.lines.find((l) => l.id === 'battery')?.volume ?? 15;
  const deepest = batteryDepth(space);
  const usual = Math.min(deepest, 6.4);
  const need = (volume * 1000) / usual;
  const top = topOf(room);
  const cutArea = cuts.reduce((sum, c) => sum + c.w * c.h, 0) / room.w;
  const least = (old ? 34 : 27) + Math.min(cutArea, 24) * 0.6;
  const wanted = (old ? 46 : 42) + Math.min(cutArea, 24);
  // Phones with removable batteries keep a strip of board beside it.
  const wide = old ? Math.min(room.w - 13, 52) : room.w;

  // Even a hopelessly crowded phone shows a little battery.
  const lowest = Math.max(
    Math.min(top - least, ...cuts.map((c) => underCamera(c, cuts, room))),
    bottomOf(room) + GAP + 12,
  );
  const under = { w: wide, h: lowest - GAP - bottomOf(room), edge: lowest };
  const tall = cuts.filter((c) => bottomOf(c) < top - least);
  const box = tall.length ? around(tall) : null;
  const left = box ? box.x - box.w / 2 - (room.x - room.w / 2) - 1 : 0;
  const right = box ? room.x + room.w / 2 - (box.x + box.w / 2) - 1 : 0;
  const beside = {
    w: Math.min(wide, Math.max(left, right)),
    h: top - least - GAP - bottomOf(room),
    edge: top - least,
  };
  const fits = (o: { w: number; h: number }) => Math.min(need, o.w * Math.max(o.h, 0));
  const isBeside = fits(beside) > fits(under) * 1.04;
  const most = isBeside ? beside : under;

  // Keep small batteries a sensible shape.
  const w = need / most.w > most.w * 0.8 ? most.w : Math.min(most.w, Math.sqrt(need));
  const h = Math.min(need / w, most.h);
  const spare = most.h - h;
  // A taller board makes good use of the space a small battery leaves.
  const grow = clamp(wanted - (top - most.edge), 0, spare);
  const hugLeft = isBeside ? left >= right : old;
  const hugRight = isBeside && !hugLeft;
  const x = room.x + (hugLeft ? w - room.w : hugRight ? room.w - w : 0) / 2;
  const y = bottomOf(room) + (spare - grow) / 2 + h / 2;
  // Short of width and height, it grows thicker instead.
  const thick = clamp((volume * 1000) / (w * h), usual, deepest);
  return { battery: { x, y, w, h }, thick, boardFrom: most.edge - grow };
}

/**
 * Where the board may end below a camera cut-out. With no room for the main chip
 * at the side of the camera, the board has to carry on underneath it.
 */
function underCamera(cut: Rect, cuts: Rect[], room: Rect): number {
  const row = around(cuts.filter((c) => Math.abs(c.y - cut.y) < (c.h + cut.h) / 2));
  const side = (room.w - row.w) / 2 + Math.abs(row.x - room.x);
  return bottomOf(cut) - (side < CHIP_WIDTH ? CHIP_STRIP : 0);
}

const CHIP_WIDTH = 19;
/** Height of board that takes the main chip, its shield and a row of connectors. */
const CHIP_STRIP = 24;
/** Clear space around the battery. */
const GAP = 1.4;

type Space = Pick<
  Plan,
  'design' | 'cavity' | 'base' | 'deck' | 'board' | 'ceiling' | 'inset' | 'tuck'
>;

/** The hollow inside the frame, and the heights things stand at. */
function measure(design: PhoneDesign, shape: BodyShape): Space {
  const { body } = design;
  const cavity = {
    x: 0,
    y: 0,
    w: shape.width - WALL * 2,
    h: shape.height - WALL * 2,
    r: clamp(shape.radius - WALL, 1, Math.min(shape.width, shape.height) / 2 - WALL - 0.1),
  };
  const ceiling = (margin: number) => -shape.backZ(WALL + margin) - COVER;
  const panel = pick(catalog.panels, design.display.panel);
  const screen = Math.min(0.75 + panel.thickness, body.thickness * 0.3);
  // A curved screen dips at the sides, and the edge of the plate has to stay below it.
  const front = Math.min(shape.half - screen, shape.frontZ(WALL - 0.8) - 0.65);
  const base = PLATE - front;
  const cooling = pick(catalog.coolings, design.inside.cooling);
  // A fan stands in a hole in the board; only its copper plate lies underneath.
  const deck = base + Math.min(cooling.id === 'fan' ? 0.35 : cooling.thickness, 0.6);
  const tall = clamp((ceiling(0.8) - deck - 0.1) / 2.7, 0.4, era(design).old ? 1.35 : 1);
  return {
    design,
    cavity,
    base,
    deck,
    ceiling,
    board: { z: deck + 0.1 + 1.35 * tall, thick: 0.65 * tall, tall },
    inset: (p) => insetAt(p.x, p.y, cavity.w, cavity.h, cavity.r),
    tuck: (p) => tucked(p, cavity),
  };
}

/** Pulls a point outside a rounded corner back on to its curve. */
function tucked(p: Point, { w, h, r }: Plan['cavity']): Point {
  const [cx, cy] = [w / 2 - r, h / 2 - r];
  const [dx, dy] = [Math.max(Math.abs(p.x) - cx, 0), Math.max(Math.abs(p.y) - cy, 0)];
  const out = Math.hypot(dx, dy);
  if (!dx || !dy || out <= r) return p;
  return {
    x: Math.sign(p.x) * (cx + (dx * r) / out),
    y: Math.sign(p.y) * (cy + (dy * r) / out),
  };
}

function plan(design: PhoneDesign, shape: BodyShape): Plan {
  const space = measure(design, shape);
  const { cavity, inset } = space;
  const { old } = era(design);
  const edges = edgeLayout(design).parts;
  const { flash } = cameraLayout(design);

  const cameras = planCameras(design, cavity, inset);
  const light = flash ? [{ x: flash.x, y: flash.y, w: 5, h: 5 }] : [];
  const cameraCuts = tidyCuts([...cameras, ...light], cavity);
  const stylus = edges.find((p) => p.kind === 'stylus');
  const silo = stylus ? siloAt(-stylus.at, cavity, cameras) : null;
  const siloCuts = silo ? [toEdge(silo, cavity)] : [];

  const strip = design.details.headphone ? 15.5 : old ? 15 : 14;
  const bottom = planBottom(design, cavity, silo, strip);
  const floor = bottomOf(cavity) + strip;
  const lost = siloCuts[0] ? siloCuts[0].w - 1 : 0;
  const left = -cavity.w / 2 + GAP + (silo && silo.x < 0 ? lost : 0);
  const right = cavity.w / 2 - GAP - (silo && silo.x > 0 ? lost : 0);
  const room = span(left, right, floor + GAP, topOf(cavity));
  const { battery, thick, boardFrom } = planBattery(space, room, cameraCuts);

  // Where the wide flex between the two boards runs.
  const flexX = battery.x + battery.w * 0.22;
  const low = span(-cavity.w / 2, cavity.w / 2, bottomOf(cavity), floor);
  const lowCuts = [bottom.motor, bottom.socket].flatMap((r) => (r ? [grown(r, 0.5)] : []));
  lowCuts.push(...siloCuts);
  const onLow = [...bottom.speakers, ...(bottom.port ? [bottom.port] : [])];

  const top = span(-cavity.w / 2, cavity.w / 2, boardFrom, topOf(cavity));
  const arm = span(battery.x + battery.w / 2 + GAP, cavity.w / 2, floor - 1, boardFrom + 1);
  const cuts = [...cameraCuts, ...siloCuts];
  const tray = edges.find((p) => p.kind === 'tray');
  const wants = [battery.x - battery.w * 0.24, battery.x, ...(old ? [] : [flexX])];
  const base = { ...space, corner: cavity.r };
  const planMain = (fan: Rect | null): Board => {
    const add = old ? [top, arm, low] : [top];
    const cut = [
      ...cuts.map((c) => withoutTongue(c, boardFrom)),
      ...(fan ? [grown(fan, 0.6)] : []),
      ...(old ? lowCuts : []),
    ];
    const taken = old ? onLow : [];
    return planBoard({
      ...base,
      add,
      cut,
      tile: 'board',
      chips: true,
      screws: screwSpots(add, cut, inset, taken),
      wants: [...wants.map((x) => ({ x, y: boardFrom })), ...cameras],
      sim: tray ? { x: (tray.side === 'left' ? 1 : -1) * cavity.w, y: tray.at } : null,
      taken,
    });
  };
  const { main, fan } =
    design.inside.cooling === 'fan'
      ? besideFan(top, cuts, inset, planMain)
      : { main: planMain(null), fan: null };
  const sub = old
    ? null
    : planBoard({
        ...base,
        add: [low],
        cut: lowCuts,
        tile: 'subBoard',
        chips: false,
        screws: screwSpots([low], lowCuts, inset, onLow),
        wants: [{ x: flexX, y: floor }],
        sim: null,
        taken: onLow,
      });

  return {
    ...space,
    ...bottom,
    cameras,
    flash,
    battery: { all: battery, cells: cellsOf(design, battery), thick, removable: old },
    main,
    sub,
    silo,
    fan,
    ...planCover(
      design,
      cavity,
      inset,
      cuts,
      [main.reader, fan, ...main.cans].filter((r) => r !== null),
    ),
  };
}

/** Carries a cut on to the edge of the board rather than leaving a thin strip below it. */
const withoutTongue = (c: Rect, edge: number): Rect =>
  bottomOf(c) - edge < 6 ? span(c.x - c.w / 2, c.x + c.w / 2, edge - 1, topOf(c)) : c;

/** Finds a place for the fan that still leaves room for the main chip. */
function besideFan(
  zone: Rect,
  cuts: Rect[],
  inset: Plan['inset'],
  planMain: (fan: Rect | null) => Board,
): { main: Board; fan: Rect | null } {
  const free = (r: Rect) =>
    corners(r).every((p) => inset(p) > -1.5) && !cuts.some((c) => overlaps(c, r, 1));
  for (const size of [20, 17, 14])
    for (const side of [0, 1, -1]) {
      const score = (r: Rect) =>
        side ? Math.hypot(r.x - side * zone.w, r.y - bottomOf(zone)) : Math.abs(r.y - zone.y);
      const fan = settle(size, size, zone, free, score);
      const main = fan && planMain(fan);
      if (main && main.cans.length) return { main, fan };
    }
  return { main: planMain(null), fan: null };
}

/** The tube for the stylus runs up one side, and stops short of a camera in its way. */
function siloAt(x: number, cavity: Rect, cameras: Rect[]): Rect {
  const w = 6.4;
  const side = clamp(x, -cavity.w / 2 + w / 2, cavity.w / 2 - w / 2);
  const floor = bottomOf(cavity);
  const above = cameras.filter((c) => Math.abs(c.x - side) < (c.w + w) / 2 + 0.5);
  const h = Math.min(125, cavity.h * 0.84, ...above.map((c) => bottomOf(c) - floor - 1));
  return { x: side, y: floor + h / 2, w, h };
}

/** Space lost to the tube, including the strip between it and the frame. */
function toEdge(silo: Rect, cavity: Rect): Rect {
  const r = grown(silo, 0.6);
  const [left, right] = [r.x - r.w / 2, r.x + r.w / 2];
  return silo.x > 0
    ? span(left, cavity.w / 2 + 1, bottomOf(r), topOf(r))
    : span(-cavity.w / 2 - 1, right, bottomOf(r), topOf(r));
}

/** Screws near the corners of each board, kept off cut-outs and other parts. */
function screwSpots(add: Rect[], cut: Rect[], inset: Plan['inset'], taken: Rect[]): Point[] {
  const spots: Rect[] = [];
  for (const zone of add) {
    if (zone.w < 20) continue;
    for (const corner of corners(zone)) {
      const near = (r: Rect) => Math.hypot(r.x - corner.x, r.y - corner.y);
      const free = (r: Rect) =>
        corners(r).every((p) => inset(p) > 0.5) &&
        ![...cut, ...taken].some((c) => overlaps(c, r, 0.4)) &&
        !spots.some((s) => overlaps(s, r, 6));
      const spot = settle(4.4, 4.4, zone, free, near);
      if (spot && near(spot) < 22) spots.push(spot);
    }
  }
  return spots;
}

/** Very fast charging needs two smaller cells side by side. */
function cellsOf(design: PhoneDesign, all: Rect): Rect[] {
  if (design.inside.charge < 100) return [all];
  const w = (all.w - 0.7) / 2;
  return [-1, 1].map((s) => ({ ...all, x: all.x + (s * (w + 0.7)) / 2, w }));
}

/**
 * The coil and the payment loop lie over the battery. They keep clear of the
 * shields if they can, so that nothing collides when the phone comes apart.
 */
function planCover(
  design: PhoneDesign,
  cavity: Rect,
  inset: Plan['inset'],
  cuts: Rect[],
  lifted: Rect[],
): Pick<Plan, 'coil' | 'loop'> {
  const { wireless, nfc } = design.inside;
  const { reader } = cameraLayout(design);
  const button = reader ? [{ x: reader.x, y: reader.y, w: reader.r * 2, h: reader.r * 2 }] : [];
  const place = (w: number, h: number, avoid: Rect[]) =>
    settle(
      w,
      h,
      cavity,
      (r) => !avoid.some((c) => overlaps(c, r, 0.5)) && corners(r).every((p) => inset(p) > 1),
      (r) => Math.hypot(r.x * 2, r.y + 6),
    );
  const fixed = [...cuts, ...button];
  for (const avoid of [[...fixed, ...lifted], fixed]) {
    if (!wireless && !nfc) break;
    if (!wireless) {
      const loop = place(Math.min(48, cavity.w - 10), 36, avoid) ?? place(30, 24, avoid);
      if (loop) return { coil: null, loop };
      continue;
    }
    const want = Math.min(17 + Math.sqrt(wireless) * 1.35, cavity.w / 2 - 6);
    for (let r = want; r > want * 0.55; r -= 1) {
      const spot = place(r * 2 + 4, r * 2 + 4, avoid);
      if (spot) return { coil: { x: spot.x, y: spot.y, r }, loop: null };
    }
  }
  return { coil: null, loop: null };
}

/* ---------------------------------------------------------------- painting */

const BLACK = '#1d1e21';
const COPPER = '#e39a6a';
const STEEL = '#cfd1d3';
const AMBER = '#c9812f';

function paintBattery(a: Atlas, { design, battery }: Plan) {
  const { w, h } = battery.cells[0]!;
  const patch = fit(TILES.battery, w, h);
  const pair = battery.cells.length > 1;
  const mAh = design.inside.battery / battery.cells.length;
  const volts = design.year < 2013 ? 3.7 : design.year < 2020 ? 3.85 : 3.89;
  const paper = battery.removable;
  const ground: Ink = paper
    ? { colour: '#e7e4dc', rough: 0.6 }
    : { colour: '#1b1c1f', rough: 0.46 };
  const bold: Ink = { colour: paper ? '#1c1d20' : '#d9dbdd', rough: 0.6 };
  const soft: Ink = { colour: paper ? '#55565a' : '#85888d', rough: 0.6 };
  const size = w / 60;
  const left = 4 * size;
  a.on(patch, patch.w / w, 0, 0, () => {
    a.fill(ground);
    if (paper) a.box(0, 0, w, 9 * size, { colour: design.frame.colour, rough: 0.5 });
    a.frame(1.6, 1.6, w - 3.2, h - 3.2, 0.18, soft, 1.4);
    const words = (t: string, y: number, high: number, ink = soft, weight = 500) =>
      a.text(t, left, y * size, high * size, ink, { weight, max: w - left * 2 });
    const kind = pair
      ? 'One of two cells'
      : design.year < 2010
        ? 'Li-ion battery'
        : 'Rechargeable Li-ion polymer battery';
    words(kind, 6.6, 2.3, paper ? { ...bold, colour: '#ffffff' } : bold, 600);
    words(`${Math.round(mAh).toLocaleString('en-GB').replace(',', ' ')} mAh`, 19, 7.4, bold, 700);
    words(
      `${volts} V   ${((mAh * volts) / 1000).toFixed(1)} Wh   charge ${(volts + 0.55).toFixed(2)} V`,
      24.4,
      2.2,
    );
    if (h > 36 * size) {
      words('Do not open, bend, crush or heat.', 30, 1.75);
      words('Take old batteries to a recycling point.', 32.8, 1.75);
    }
    if (h > 50 * size) batteryMarks(a, left, h - 12 * size, size, w, bold, soft);
  });
}

/** Printed symbols, a square code and a serial number along the foot of the label. */
function batteryMarks(a: Atlas, x: number, y: number, s: number, w: number, bold: Ink, soft: Ink) {
  a.ink(bold, (c) => {
    c.lineWidth = 0.42 * s;
    c.strokeRect(x + 1.2 * s, y + 2 * s, 4 * s, 5 * s);
    c.strokeRect(x + 0.6 * s, y + 1 * s, 5.2 * s, 0.5 * s);
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + 6.4 * s, y + 8 * s);
    c.moveTo(x + 6.4 * s, y);
    c.lineTo(x, y + 8 * s);
    c.stroke();
    c.beginPath();
    c.arc(x + 13 * s, y + 4.2 * s, 3.4 * s, 0, Math.PI * 2);
    c.stroke();
    c.fillRect(x + 11 * s, y + 3.95 * s, 4 * s, 0.6 * s);
    c.fillRect(x + 12.7 * s, y + 2.3 * s, 0.6 * s, 4 * s);
  });
  const roll = dice(12);
  const cell = 0.62 * s;
  const left = w - x - cell * 12;
  for (let i = 0; i < 144; i++) {
    const [cx, cy] = [i % 12, Math.floor(i / 12)];
    if (cx === 0 || cy === 11 || roll() > 0.52)
      a.box(left + cx * cell, y + cy * cell, cell, cell, bold);
  }
  a.text('BT-4471 0914', x + 19 * s, y + 7.4 * s, 1.7 * s, soft);
}

/** Stamped plate: pockets between ribs, and glue strips on the bed of the battery. */
function paintMidframe(a: Atlas, { design, cavity, battery, main }: Plan) {
  const patch = fit(TILES.midframe, cavity.h, cavity.w);
  const metal: Ink = { colour: '#e2e3e5', rough: 0.44, metal: 1 };
  const deep: Ink = { ...metal, colour: '#c3c5c8', rough: 0.52, high: 0.3 };
  const pocket = (r: Rect, radius = 1.4) => {
    const [x, y] = [r.x - r.w / 2, -r.y - r.h / 2];
    a.box(x, y, r.w, r.h, deep, radius);
    a.frame(x + 0.15, y + 0.15, r.w - 0.3, r.h - 0.3, 0.3, { ...deep, colour: '#a4a6aa' }, radius);
  };
  const draw = () => {
    a.fill(metal);
    const zone = main.bounds;
    const columns = 5;
    const w = (zone.w - 8) / columns;
    const rows = Math.max(1, Math.round((zone.h - 6) / w));
    const h = (zone.h - 6) / rows;
    for (let i = 0; i < columns; i++)
      for (let j = 0; j < rows; j++)
        pocket({
          x: zone.x + (i - (columns - 1) / 2) * w,
          y: zone.y + (j - (rows - 1) / 2) * h,
          w: w - 1.4,
          h: h - 1.4,
        });

    const bed = grown(battery.all, 0.8);
    a.shade(bed.x - bed.w / 2, -bed.y - bed.h / 2, bed.w, bed.h, 2, 0.5);
    a.box(
      bed.x - bed.w / 2,
      -bed.y - bed.h / 2,
      bed.w,
      bed.h,
      { ...metal, colour: '#d2d4d7', high: 0.36 },
      2,
    );
    const glue: Ink = { colour: '#2c2d31', rough: 0.35, high: 0.5 };
    for (const side of battery.removable ? [] : [-1, 1]) {
      const x = bed.x + side * bed.w * 0.27 - bed.w * 0.13;
      a.box(x, -bed.y - bed.h * 0.42, bed.w * 0.26, bed.h * 0.84, glue, 1);
      a.box(x, -bed.y + bed.h * 0.42 - 5, bed.w * 0.26, 5, { ...glue, colour: '#e8e6df' }, 1);
      a.text(
        'PULL',
        x + bed.w * 0.13,
        -bed.y + bed.h * 0.42 - 1.6,
        2,
        { ...glue, colour: '#47494e' },
        { align: 'center', weight: 700 },
      );
    }
    const etched: Ink = { ...deep, colour: '#8d9095' };
    a.text(design.name.toUpperCase(), bed.x, -bed.y, 2.1, etched, {
      align: 'center',
      weight: 700,
      max: bed.w * 0.22,
    });
    a.text(`${design.year} FRAME`, bed.x, -bed.y + 3.4, 1.5, etched, {
      align: 'center',
      max: bed.w * 0.22,
    });

    const foot = bottomOf(bed) - 1.5;
    const strip = foot + cavity.h / 2 - 3;
    for (let i = 0; i < 6; i++)
      pocket({
        x: ((i - 2.5) * (cavity.w - 10)) / 6,
        y: foot - strip / 2,
        w: (cavity.w - 10) / 6 - 1.4,
        h: strip,
      });
  };
  a.on(patch, patch.w / cavity.h, -cavity.w / 2, -cavity.h / 2, draw, true);
}

function paintSheets(a: Atlas) {
  // A vapour chamber: a field of shallow dimples.
  a.on(TILES.chamber, 1, 0, 0, () => {
    a.fill({ colour: '#f0f0f0', rough: 0.3, metal: 1 });
    for (let i = 0; i < 34; i++)
      for (let j = 0; j < 22; j++)
        a.dot(5 + i * 5.6, 5 + j * 5.6, 1.3, {
          colour: '#e2e2e2',
          rough: 0.36,
          metal: 1,
          high: 0.44,
        });
  });

  a.on(TILES.brushed, 1, 0, 0, () => a.fill({ colour: '#f0f0f0', rough: 0.34, metal: 1 }));
  a.grain(TILES.brushed, 900, 160, 0.045, 3);

  // Antenna loops, copper on dark film.
  const { w, h } = TILES.antenna;
  a.on(TILES.antenna, 1, 0, 0, () => {
    a.fill({ colour: '#26211f', rough: 0.42 });
    for (let i = 0; i < 5; i++)
      a.frame(
        7 + i * 5,
        7 + i * 5,
        w - 14 - i * 10,
        h - 14 - i * 10,
        2.6,
        { colour: '#d08a55', rough: 0.35, metal: 1, high: 0.6 },
        26 - i * 4,
      );
  });

  a.on(TILES.flex, 1, 0, 0, () => {
    a.fill({ colour: '#c4c4c4', rough: 0.35 });
    for (let x = 8; x < TILES.flex.w - 8; x += 7)
      a.box(x, 0, 3.6, TILES.flex.h, { colour: '#ffffff', rough: 0.3, metal: 0.25, high: 0.6 });
  });

  a.on(TILES.mesh, 4, 0, 0, () => {
    a.fill({ colour: '#5a5c60', rough: 0.4, metal: 1 });
    for (let y = 0.5; y < 20; y += 1)
      for (let x = 0.5 + (y % 2) / 2; x < 20; x += 1)
        a.dot(x, y, 0.3, { colour: '#101012', rough: 0.9, high: 0.1 });
  });

  a.on(TILES.sensor, 6, 0, 0, () => {
    a.fill({ colour: '#1a1b1f', rough: 0.4 });
    a.box(1, 1.4, 8, 10.4, { colour: '#23344a', rough: 0.08, metal: 0.4 }, 0.6);
    a.box(1.6, 2, 6.8, 9.2, { colour: '#2f4a68', rough: 0.06, metal: 0.5 }, 0.4);
  });

  paintLens(a);
  paintSpeaker(a);

  const plain: [keyof typeof TILES, Ink][] = [
    ['matte', { colour: '#ffffff', rough: 0.72 }],
    ['satin', { colour: '#ffffff', rough: 0.42 }],
    ['gloss', { colour: '#ffffff', rough: 0.14 }],
    ['metal', { colour: '#ffffff', rough: 0.36, metal: 1 }],
    ['shiny', { colour: '#ffffff', rough: 0.16, metal: 1 }],
    ['graphite', { colour: '#ffffff', rough: 0.4, metal: 0.65 }],
  ];
  for (const [name, i] of plain) a.on(TILES[name], 1, 0, 0, () => a.fill(i));
  a.grain(TILES.graphite, 900, 2, 0.05, 6);
}

/** Coated glass over a dark barrel, with the iris in the middle. */
function paintLens(a: Atlas) {
  a.on(TILES.lens, 50, -1, -1, () => {
    const ring = (r: number, colour: string, rough: number, metal = 0) =>
      a.dot(0, 0, r, { colour, rough, metal });
    ring(1.5, '#0b0c12', 0.05);
    ring(0.95, '#171a38', 0.04, 0.3);
    ring(0.86, '#1e2350', 0.04, 0.35);
    ring(0.74, '#182a4c', 0.04, 0.35);
    ring(0.6, '#10203a', 0.04, 0.3);
    ring(0.44, '#0a0f1e', 0.04, 0.2);
    ring(0.3, '#050609', 0.04);
    a.dot(-0.34, -0.38, 0.13, { colour: '#7a86d8', rough: 0.05 });
    a.dot(0.3, 0.42, 0.07, { colour: '#4fae8c', rough: 0.05 });
  });
}

/** Black box with a gold aerial printed on it by laser. */
function paintSpeaker(a: Atlas) {
  a.on(TILES.speaker, 10, 0, 0, () => {
    a.fill({ colour: '#1f2023', rough: 0.62 });
    a.box(1.2, 1.2, 9, 5.4, { colour: '#292a2e', rough: 0.6, high: 0.62 }, 0.8);
    const gold: Ink = { colour: '#cf9d55', rough: 0.4, metal: 1, high: 0.56 };
    a.line(
      [
        { x: 21.6, y: 8.2 },
        { x: 21.6, y: 1.2 },
        { x: 12, y: 1.2 },
        { x: 12, y: 4.4 },
        { x: 19.4, y: 4.4 },
      ],
      0.9,
      gold,
    );
    a.line(
      [
        { x: 12, y: 6.4 },
        { x: 19.4, y: 6.4 },
        { x: 19.4, y: 8.4 },
      ],
      0.6,
      gold,
    );
    a.text('SPK 8R 1.2W', 1.9, 3.4, 0.9, { colour: '#8d9095', rough: 0.6 });
    a.text('LEFT 0427', 1.9, 5, 0.9, { colour: '#6e7175', rough: 0.6 });
  });
}

/* ---------------------------------------------------------------- building */

const loopOf = (r: Rect, radius: number): Point[] => soften(corners(r), () => radius);
/** The same, trimmed where the corner of the phone would cut across it. */
const within = (p: Plan, r: Rect, radius: number) => loopOf(r, radius).map(p.tuck);
const holeOf = (r: Rect, radius: number) => loopOf(r, radius).reverse();
/** A box that follows the corner of the phone where it meets it. */
const cornered = (p: Plan, r: Rect) =>
  soften(corners(r), (c) => (p.inset(c) < 0 ? p.cavity.r : 1.2)).map(p.tuck);

function buildMidframe(out: Batch, p: Plan) {
  const { cavity, base, battery } = p;
  const look = pick(catalog.frames, p.design.frame.material).look;
  const tint = look === 'metal' ? '#d9dbde' : era(p.design).old ? '#8d9094' : '#a9acb1';
  const metal = skin('metal', tint);
  const plate = { patch: fit(TILES.midframe, cavity.h, cavity.w), tint, quarter: true };
  const front = frontLayout(p.design);
  const holes: Point[][] = [];
  holes.push(holeOf(slotOf(p), 1.2));
  const { selfie } = front;
  if (selfie && p.inset({ x: -selfie.x, y: selfie.y }) > 2.6)
    holes.push(circle(-selfie.x, selfie.y, 2.3, 16, true));
  const edge = outline(cavity.w, cavity.h, cavity.r, 2.3, 7);
  out.sheet([edge, ...holes], base - PLATE, base, plate, cavity, {
    side: metal,
    floor: skin('metal', '#a3a6ab'),
  });

  // The wall around the edge, broken where the aerials need plastic.
  const high = Math.min(1.7, p.ceiling(-0.6) - base);
  const wall = outline(cavity.w + 1.5, cavity.h + 1.5, cavity.r + 0.75, 2.3, 7);
  const rim = skin('metal', look === 'metal' ? '#c3c5c9' : tint);
  out.sheet([wall, [...edge].reverse()], base - PLATE, base + high, rim, cavity);
  const seal = p.design.inside.water;
  if (seal !== 'none') {
    const [a, b] = [1.05, 0.5].map((g) =>
      outline(cavity.w + g, cavity.h + g, cavity.r + g / 2, 2.3, 7),
    );
    out.sheet(
      [a!, b!.reverse()],
      base + high,
      base + high + 0.12,
      skin('matte', '#26272b'),
      cavity,
    );
  }
  for (const e of edgeLayout(p.design).parts) edgePart(out, p, e, high);

  // Ribs that hold the battery, with open corners.
  const bed = grown(battery.all, 0.75);
  const rib = Math.min(1.3, high);
  for (const s of [1, -1]) {
    const x = bed.x + (s * bed.w) / 2;
    const y = bed.y + (s * bed.h) / 2;
    if (Math.abs(x) < cavity.w / 2 - 0.4)
      out.block({ x, y: bed.y, w: 0.6, h: bed.h - 9 }, base, base + rib, metal, { bevel: 0.12 });
    out.block({ x: bed.x, y, w: bed.w - 9, h: 0.6 }, base, base + rib, metal, { bevel: 0.12 });
  }
  const post = p.board.z - p.board.thick - base;
  for (const s of screwsOf(p))
    if (post > 0.2)
      out.turned(s.x, s.y, metal, 14, [2, base], [1.7, base + post], [0.8, base + post]);

  buildFrontParts(out, p, front);
  if (p.silo) buildSilo(out, p, p.silo);
}

const screwsOf = (p: Plan) => [...p.main.screws, ...(p.sub?.screws ?? [])];

/** Switches behind the side keys, and plastic where the aerial lines cross the frame. */
function edgePart(
  out: Batch,
  p: Plan,
  e: ReturnType<typeof edgeLayout>['parts'][number],
  high: number,
) {
  const { cavity, base } = p;
  const upright = e.side === 'left' || e.side === 'right';
  const sign = e.side === 'left' || e.side === 'top' ? 1 : -1;
  const at = (into: number, thick: number, long: number): Rect =>
    upright
      ? { x: sign * (cavity.w / 2 - into), y: e.at, w: thick, h: long }
      : { x: -e.at, y: sign * (cavity.h / 2 - into), w: long, h: thick };
  if (e.kind === 'antenna')
    out.block(at(-0.36, 0.86, 2), base - PLATE, base + high + 0.03, skin('matte', '#eceae4'));
  if (['power', 'volumeUp', 'volumeDown', 'action', 'mute', 'camera'].includes(e.kind)) {
    out.block(at(0.35, 0.7, e.length + 2), base, base + high * 0.9, skin('satin', AMBER));
    out.block(at(-0.1, 0.4, 3.4), base + 0.1, base + high * 0.85, skin('shiny', STEEL));
  }
}

/** Where the cable of the screen comes through, between the battery and the board. */
const slotOf = ({ battery }: Plan): Rect => ({
  x: battery.all.x,
  y: topOf(battery.all) + 0.7,
  w: 15,
  h: 2.6,
});

/** What the screen rests on: dark heat sheets, a copper patch and strips of foam. */
function buildScreenBed(out: Batch, p: Plan) {
  const { cavity } = p;
  const front = p.base - PLATE;
  const slot = slotOf(p).y;
  const flat = (r: Rect, radius: number, thick: number, look: Skin) =>
    out.sheet([within(p, r, radius)], front - thick, front, look, r);
  const [side, end] = [cavity.w / 2 - 3.5, cavity.h / 2 - 12];
  const dark = skin('graphite', '#3f4147');
  flat(span(-side, side, -end, slot - 3), 2, 0.08, dark);
  if (end - slot > 8) flat(span(-side, side, slot + 3, end), 2, 0.08, dark);
  const hot = hotSpot(p);
  const patch = { x: clamp(hot.x, 13 - side, side - 13), y: hot.y, w: 22, h: 13 };
  if (topOf(patch) < end - 1 && bottomOf(patch) > slot + 4)
    flat(patch, 1, 0.14, skin('brushed', COPPER));
  for (const s of [1, -1])
    flat({ x: 0, y: s * (end + 4), w: cavity.w * 0.5, h: 2 }, 0.6, 0.2, skin('matte', '#26272b'));
}

/** Parts that face the screen: front camera, sensors, earpiece and fingerprint reader. */
function buildFrontParts(out: Batch, p: Plan, front: ReturnType<typeof frontLayout>) {
  const { base, cavity } = p;
  const from = base - PLATE - 0.35;
  buildScreenBed(out, p);
  const face = (r: Rect, tile: keyof typeof TILES, tint: string) =>
    out.block(r, from, base + 0.25, skin('satin', BLACK), {
      floor: skin(tile, tint),
      radius: 0.8,
      foot: 0.8,
    });
  const lowered = (r: Rect): Rect => {
    const y = Math.min(r.y, topOf(cavity) - r.h / 2 - 0.4);
    return { ...r, y };
  };
  for (const s of [front.selfie, ...front.sensors]) {
    if (!s) continue;
    const size = Math.min(Math.max(s.r * 2.3, 3), 5.4);
    face(lowered({ x: -s.x, y: s.y, w: size, h: size }), 'lens', '#ffffff');
  }
  const loud = p.design.inside.speakers !== 'mono';
  const ear = { x: 0, y: topOf(cavity), w: loud ? 17 : 11, h: loud ? 4.6 : 3 };
  const clear = [front.selfie, ...front.sensors].every(
    (s) => !s || Math.abs(s.x) > ear.w / 2 + 3 || s.y < topOf(cavity) - 6,
  );
  if (clear) face(lowered(ear), 'mesh', '#ffffff');
  const { unlock } = p.design.inside;
  if (unlock === 'underScreen' || unlock === 'faceAndUnder')
    face({ x: 0, y: -cavity.h * 0.27, w: 9.4, h: 12.4 }, 'sensor', '#ffffff');
}

/** A tube for the stylus, with the end of the pen showing. */
function buildSilo(out: Batch, p: Plan, r: Rect) {
  const radius = Math.min(2.9, (p.ceiling(0) - p.base) / 2 - 0.05);
  const z = p.base + radius;
  const [low, high] = [bottomOf(r), topOf(r)];
  out.tube(skin('satin', '#2b2c30'), radius, radius, 14, [r.x, low + 2, z], [r.x, high, z]);
  out.tube(
    skin('satin', p.design.frame.colour),
    radius * 0.8,
    radius * 0.8,
    12,
    [r.x, low + 0.2, z],
    [r.x, low + 3, z],
  );
  for (const y of [low + 12, r.y, high - 6])
    out.tube(
      skin('metal', '#8d9094'),
      radius + 0.04,
      radius + 0.04,
      14,
      [r.x, y, z],
      [r.x, y + 3, z],
    );
}

/* ----------------------------------------------------------------- cooling */

/** The spot that gets hot. */
const hotSpot = (p: Plan): Rect => p.main.cans[0]?.chips[0] ?? p.main.bounds;

function buildCooling(out: Batch, p: Plan) {
  const { cavity, base, deck } = p;
  const hot = hotSpot(p);
  const { id } = pick(catalog.coolings, p.design.inside.cooling);
  const low = base + 0.02;
  const copper = skin('brushed', COPPER);
  const black = skin('graphite', '#4a4c52');
  const top = topOf(p.main.bounds) - 5;
  // Large sheets run from the board down behind the battery.
  const sheet = (w: number, share: number): Rect =>
    span(-cavity.w * w * 0.5, cavity.w * w * 0.5, top - cavity.h * share, top);
  const flat = (r: Rect, look: Skin, z0 = low, z1 = deck - 0.02, radius = 3) =>
    out.sheet([within(p, r, radius)], z0, z1, look, r);
  const local = (w: number, h: number): Rect => ({
    x: clamp(hot.x, w / 2 + 3 - cavity.w / 2, cavity.w / 2 - w / 2 - 3),
    y: Math.min(hot.y, cavity.h / 2 - h / 2 - 4),
    w,
    h,
  });
  const chamber = (r: Rect, tint: string) => {
    flat(grown(r, 1), skin('brushed', tint), low, low + (deck - low) * 0.4);
    out.sheet([within(p, r, 3)], low, deck - 0.02, skin('chamber', tint), r, {
      side: skin('brushed', tint),
    });
    out.tube(
      skin('brushed', tint),
      0.7,
      0.1,
      6,
      [r.x, bottomOf(r) - 4, low + 0.1],
      [r.x, bottomOf(r), low + 0.1],
    );
  };
  const build: Record<string, () => void> = {
    foil: () => flat(sheet(0.84, 0.3), copper, low, deck - 0.02, 0.6),
    plate: () => flat(sheet(0.84, 0.36), skin('brushed', '#a9adb3'), low, deck - 0.02, 1.5),
    graphite: () => flat(sheet(0.82, 0.55), black),
    graphiteStack: () => {
      const step = (deck - low) / 3;
      flat(sheet(0.88, 0.7), black, low, low + step);
      flat(sheet(0.74, 0.52), { ...black, tint: '#5e6168' }, low, low + step * 2);
      flat(sheet(0.58, 0.32), { ...black, tint: '#75787f' }, low, deck - 0.02);
    },
    graphene: () => flat(sheet(0.92, 0.82), { ...black, tint: '#56606e' }),
    heatPipe: () => heatPipe(out, p, local(24, 20), low),
    vapour: () => chamber(local(34, Math.min(66, cavity.h * 0.45)), COPPER),
    vapourLarge: () => chamber(sheet(0.8, 0.66), COPPER),
    vapourSteel: () => chamber(sheet(0.82, 0.7), '#a4aab2'),
    fan: () => chamber(local(34, 60), COPPER),
    pump: () => liquidLoop(out, p, sheet(0.84, 0.7), low),
  };
  build[id]?.();
}

/** A flattened copper pipe from the chip, down one side to a cool plate. */
function heatPipe(out: Batch, p: Plan, plate: Rect, low: number) {
  const { cavity, deck } = p;
  const copper = skin('brushed', COPPER);
  out.sheet([within(p, plate, 1)], low, low + 0.15, copper, plate);
  const side = plate.x > 0 ? -1 : 1;
  const x = side * (cavity.w / 2 - 8);
  const end = -cavity.h * 0.2;
  const z = (low + deck) / 2;
  const path = soften(
    [
      { x: plate.x - side * 9, y: plate.y },
      { x, y: plate.y },
      { x, y: end },
    ],
    (q) => (q.x === x && q.y === plate.y ? 9 : 0.01),
  );
  out.tube(
    skin('shiny', COPPER),
    2.7,
    (deck - low) / 2,
    8,
    ...path.map((q): Triple => [q.x, q.y, z]),
  );
  const foot = { x: x - side * 6, y: end + 4, w: 18, h: 16 };
  out.sheet([within(p, foot, 1)], low, low + 0.15, copper, foot);
}

/** A thin channel that winds back and forth, with a small pump at the top. */
function liquidLoop(out: Batch, p: Plan, area: Rect, low: number) {
  const { deck } = p;
  out.sheet([within(p, area, 3)], low, low + 0.12, skin('graphite', '#4a4c52'), area);
  const rows = 9;
  const step = (area.h - 10) / (rows - 1);
  const [l, r] = [area.x - area.w / 2 + 6, area.x + area.w / 2 - 6];
  const bends = Array.from({ length: rows * 2 }, (_, i) => ({
    x: Math.floor((i + 1) / 2) % 2 ? r : l,
    y: topOf(area) - 5 - Math.floor(i / 2) * step,
  }));
  const z = (low + deck) / 2;
  const path = soften(bends, () => step / 2);
  out.tube(
    skin('gloss', '#2f9fd0'),
    1.5,
    (deck - low) / 2,
    6,
    ...path.map((q): Triple => [q.x, q.y, z]),
  );
  const pump = { x: area.x, y: topOf(area) - 5, w: 10, h: 7 };
  out.block(pump, low, deck, skin('brushed', STEEL), { radius: 1.5 });
}

/** A blower beside the board, with copper fins at its mouth. */
function buildFan(out: Batch, p: Plan, r: Rect) {
  const z0 = p.deck + 0.05;
  const z1 = Math.min(p.ceiling(0), z0 + 3.4);
  const black = skin('satin', '#2a2b2f');
  const size = r.w;
  const mouth = size * 0.4;
  out.sheet([within(p, r, size * 0.2), circle(r.x, r.y, mouth, 28, true)], z0, z1, black, r);
  out.block(grown(r, -0.4), z0, z0 + 0.25, black, { floor: black });
  out.turned(
    r.x,
    r.y,
    skin('shiny', COPPER),
    18,
    [size * 0.15, z0],
    [size * 0.15, z1 - 0.3],
    [size * 0.12, z1 - 0.1],
    [0, z1 - 0.1],
  );
  const blades = 13;
  for (let i = 0; i < blades; i++) {
    const at = (radius: number, turn: number) => {
      const a = ((i + turn) / blades) * Math.PI * 2;
      return { x: r.x + Math.cos(a) * radius, y: r.y + Math.sin(a) * radius };
    };
    const [a, b] = [size * 0.14, mouth * 0.93];
    out.sheet(
      [[at(a, 0), at(b, 0.75), at(b, 0.98), at((a + b) / 2, 0.52), at(a, 0.22)]],
      z0 + 0.4,
      z1 - 0.35,
      skin('satin', '#d98d5c'),
      r,
    );
  }
  for (let i = 0; i < 9; i++)
    out.block(
      { x: r.x - size * 0.3 + (i * size * 0.6) / 8, y: topOf(r) - 1.1, w: 0.3, h: 2 },
      z1,
      z1 + 0.35,
      skin('metal', COPPER),
    );
}

/* ----------------------------------------------------- battery and cameras */

function buildBattery(out: Batch, p: Plan) {
  const { battery, deck } = p;
  const z0 = deck + 0.2;
  const z1 = z0 + battery.thick;
  const { all, removable } = battery;
  const patch = fit(TILES.battery, battery.cells[0]!.w, all.h);
  const side = skin('satin', removable ? '#2b2c30' : '#222327');
  const tab = removable ? 0 : 3.4;
  for (const c of battery.cells) {
    const cell = { ...c, y: c.y - tab / 2, h: c.h - tab };
    out.block(
      cell,
      z0,
      z1,
      { patch },
      {
        side,
        floor: side,
        bounds: c,
        radius: removable ? 1.4 : 2.4,
        bevel: removable ? 0.25 : 0.7,
        steps: 4,
        foot: 0.6,
      },
    );
    if (removable) {
      for (let i = 0; i < 4; i++)
        out.block(
          { x: c.x - 9 + i * 3, y: topOf(c) - 0.1, w: 1.8, h: 0.5 },
          z0 + 1,
          z1 - 0.9,
          skin('shiny', '#e2b45c'),
        );
      continue;
    }
    // The sealed edge of the pouch, with its protection circuit under tape.
    const strip = { x: c.x, y: topOf(c) - 1.8, w: c.w - 3, h: 3 };
    out.block(strip, z0 + 0.2, z0 + (z1 - z0) * 0.62, skin('satin', '#d3a03a'), {
      bevel: 0.2,
      floor: side,
    });
  }
  const plug = p.main.given[0];
  if (plug && !removable) {
    const z = p.board.z + 0.75 * p.board.tall;
    const tape = z0 + (z1 - z0) * 0.62 + 0.05;
    out.ribbon(
      skin('flex', '#3a3b40'),
      5,
      [plug.x, topOf(all) - 2.6, tape],
      [plug.x, topOf(all) - 0.2, tape],
      [plug.x, (topOf(all) + plug.y) / 2, z + 0.1],
      [plug.x, plug.y, z + 0.05],
    );
    out.block(plug, z, z + 0.35, skin('satin', '#2b2c30'), { radius: 0.3, bevel: 0.08 });
  }
}

/** Thickest battery that fits under the coil and the back. */
function batteryDepth(p: Space): number {
  const { wireless, nfc, unlock } = p.design.inside;
  const spare = wireless || nfc || unlock === 'rear' ? 0.65 : 0.1;
  return Math.max(p.ceiling(GAP) - spare - p.deck - 0.25, 0.8);
}

function buildCameras(out: Batch, p: Plan) {
  const { base, board } = p;
  const from = base + 0.1;
  const deep = p.ceiling(0.6) - from;
  p.cameras.forEach((c, i) => {
    const depth = clamp(c.lens.depth, 1.5, deep);
    const box = from + depth * 0.5;
    const top = from + depth;
    const r = Math.min(c.hole.r * 0.74, Math.min(c.w, c.h) / 2 - 0.25);
    cameraBody(out, c, from, box, top, r);
    const plug = p.main.given[p.main.given.length - p.cameras.length + i];
    if (!plug) return;
    const z = board.z + 0.75 * board.tall;
    const edge = nearestEdge(c, plug);
    out.ribbon(
      skin('flex', AMBER),
      4.6,
      [edge.x, edge.y, from + depth * 0.3],
      [(edge.x + plug.x) / 2, (edge.y + plug.y) / 2, z + 0.25],
      [plug.x, plug.y, z + 0.05],
    );
    out.block(plug, z, z + 0.35, skin('satin', '#2b2c30'), {
      radius: 0.3,
      bevel: 0.08,
      floor: skin('pins'),
    });
  });
  if (p.flash) {
    const { x, y } = p.flash;
    const z = Math.min(from + 2.6, p.ceiling(0.6));
    out.block({ x, y, w: 4.4, h: 4.4 }, from, z - 0.3, skin('satin', '#e9e7e0'), { radius: 0.5 });
    out.turned(x, y, skin('gloss', '#f3cf55'), 16, [1.6, z - 0.3], [1.5, z], [0, z]);
  }
}

const nearestEdge = (r: Rect, to: Point): Point => ({
  x: clamp(to.x, r.x - r.w / 2 + 2.3, r.x + r.w / 2 - 2.3),
  y: clamp(to.y, r.y - r.h / 2 + 2.3, r.y + r.h / 2 - 2.3),
});

/** A metal can with a threaded barrel and coated glass. A periscope shows a square window. */
function cameraBody(out: Batch, c: Camera, from: number, box: number, top: number, r: number) {
  const { x, y } = c.hole;
  const can = skin('brushed', c.lens.type === 'ultrawide' ? '#9a9ca1' : '#c2c3c6');
  const black = skin('satin', '#232427');
  const dark = skin('satin', '#111215');
  const glass = skin('lens');
  const low = {
    side: can,
    floor: skin('metal', '#77797d'),
    radius: 0.7,
    bevel: 0.2,
  };
  if (c.lens.type === 'periscope') {
    out.block(c, from, top - 0.3, black, { ...low, side: black });
    const frame = { x, y, w: r * 1.7, h: r * 1.7 };
    out.block(frame, top - 0.3, top, skin('metal', '#b9bbbf'), { radius: 0.6, bevel: 0.1 });
    out.block(grown(frame, -0.7), top - 0.02, top + 0.02, glass, { radius: 0.3 });
    return;
  }
  out.block(c, from, box, can, low);
  out.turned(
    x,
    y,
    skin('metal', '#d9a95a'),
    26,
    [r + 0.35, box],
    [r + 0.35, box + 0.35],
    [r, box + 0.35],
  );
  const step = (top - box - 0.35) / 3;
  const z = box + 0.35;
  out.turned(
    x,
    y,
    black,
    28,
    [r, z],
    [r, z + step],
    [r * 0.95, z + step],
    [r * 0.95, top - 0.12],
    [r * 0.9, top],
    [r * 0.76, top],
  );
  const bowl = r * 0.68;
  out.turned(x, y, dark, 28, [r * 0.76, top], [bowl, top - 0.35]);
  out.turned(
    x,
    y,
    glass,
    24,
    [bowl, top - 0.35],
    [bowl * 0.8, top - 0.2],
    [bowl * 0.45, top - 0.1],
    [0, top - 0.06],
  );
}

/* ------------------------------------------- bottom strip, coil and screws */

function buildBottom(out: Batch, boxes: Batch, p: Plan) {
  const { board, deck } = p;
  const face = board.z;
  const roof = p.ceiling(0.3);
  const black = skin('satin', '#25262a');
  for (const s of p.speakers) {
    const box = grown(s, -0.35);
    boxes.sheet(
      [cornered(p, box)],
      face + 0.1,
      Math.min(roof, face + 3.4),
      { patch: fit(TILES.speaker, 23, 9) },
      box,
      {
        side: black,
        floor: black,
      },
    );
    const wide = clamp(s.w - 8, 2, 12);
    const straight = Math.max(p.cavity.w / 2 - p.cavity.r - wide / 2, 0);
    const mouth = { x: clamp(s.x, -straight, straight), y: bottomOf(s) + 0.2, w: wide, h: 0.5 };
    boxes.block(mouth, face + 0.3, Math.min(roof, face + 2), skin('mesh'), {});
  }
  if (p.port) buildPort(out, p, p.port, face, roof);
  if (p.socket) {
    const { x, y, w, h } = p.socket;
    const r = Math.min((roof - deck) / 2 - 0.1, w / 2 - 0.4, 2.9);
    const z = deck + 0.1 + r;
    out.tube(black, r, r, 16, [x, y - h / 2, z], [x, y + h / 2 - 2, z]);
    out.tube(
      skin('shiny', '#e2b45c'),
      r + 0.1,
      r + 0.1,
      16,
      [x, y - h / 2 + 0.02, z],
      [x, y - h / 2 + 1, z],
    );
    out.block({ x, y: y + h / 2 - 2, w: w - 0.6, h: 4 }, deck + 0.1, z + r * 0.8, black, {
      bevel: 0.2,
    });
  }
  if (p.motor) buildMotor(out, p, p.motor, roof);
  if (p.sub) mainFlex(out, p, p.sub);
}

function buildPort(out: Batch, p: Plan, r: Rect, face: number, roof: number) {
  const { port } = p.design.details;
  const steel = skin('brushed', STEEL);
  const dark = skin('satin', '#0d0d0f');
  const high = Math.min(port === 'magnetic' ? 1.6 : port === 'mini' ? 3.8 : 3, roof - face);
  const z = face + high / 2;
  const [low, back] = [bottomOf(r), topOf(r)];
  const round = port === 'barrel' ? high / 2 : (r.w - 1.4) / 2;
  const pipe = port === 'reversible' || port === 'barrel';
  if (pipe) {
    out.tube(steel, round, high / 2, 16, [r.x, low, z], [r.x, back - 2, z]);
    out.tube(dark, round * 0.86, high * 0.36, 16, [r.x, low - 0.02, z], [r.x, low + 0.1, z]);
  } else {
    out.block({ ...r, w: r.w - 1.4 }, face, face + high, steel, { bevel: 0.35, radius: 0.4 });
    out.block({ x: r.x, y: low + 0.05, w: r.w - 2.6, h: 0.2 }, face + 0.3, face + high - 0.3, dark);
  }
  out.block(
    { x: r.x, y: back - 1.2, w: r.w - 0.4, h: 2.4 },
    face,
    face + high * 0.7,
    skin('pins'),
    { bevel: 0.15 },
  );
  const seal = skin('satin', '#c2452d');
  const { water } = p.design.inside;
  if (water !== 'ip67' && water !== 'ip68') return;
  if (pipe) {
    out.tube(seal, round + 0.15, high / 2 + 0.12, 16, [r.x, low + 0.8, z], [r.x, low + 1.7, z]);
  } else {
    const ring = { x: r.x, y: low + 1.3, w: r.w - 1.1, h: 0.9 };
    out.block(ring, face, face + high + 0.12, seal, { bevel: 0.35, radius: 0.2 });
  }
}

/** Coin motors spin an uneven weight; precise ones slide a heavy bar. */
function buildMotor(out: Batch, p: Plan, r: Rect, roof: number) {
  const z0 = p.deck + 0.1;
  const steel = skin('brushed', '#d5d6d8');
  if (p.design.inside.haptics === 'basic') {
    const top = Math.min(roof, z0 + 2.8);
    const size = Math.min(r.w, r.h) / 2;
    out.turned(
      r.x,
      r.y,
      steel,
      26,
      [size, z0],
      [size, top - 0.25],
      [size - 0.25, top],
      [size * 0.3, top],
      [size * 0.26, top - 0.12],
      [0, top - 0.12],
    );
    return;
  }
  const top = Math.min(roof, z0 + 3.2);
  out.block(r, z0, z0 + 0.4, steel, { radius: 1 });
  out.block({ ...r, w: r.w - 4 }, z0, top, steel, { radius: 0.8, bevel: 0.3 });
  out.block({ ...r, w: r.w - 9, h: r.h - 3 }, top, top + 0.02, skin('metal', '#8f9195'), {
    radius: 0.8,
  });
}

/** Wide flex behind the battery, and two thin aerial cables beside it. */
function mainFlex(out: Batch, p: Plan, sub: Board) {
  const [a, b] = [p.main.given[2], sub.given[0]];
  if (!a || !b) return;
  const { z, tall } = p.board;
  const low = p.deck + 0.08;
  const high = z + 0.72 * tall;
  out.ribbon(
    skin('flex', '#b06a28'),
    9,
    [a.x, a.y, high],
    [a.x, a.y - 2.4, high],
    [a.x, topOf(p.battery.all) - 1, low],
    [b.x, bottomOf(p.battery.all) + 1, low],
    [b.x, b.y + 2.2, high],
    [b.x, b.y, high],
  );
  for (const plug of [a, b])
    out.block(plug, high, high + 0.3 * tall, skin('satin', '#2b2c30'), {
      radius: 0.3,
      bevel: 0.08,
    });
}

function buildCover(out: Batch, p: Plan) {
  const { coil, loop, design } = p;
  const film = skin('graphite', '#3a3b40');
  // Just under the back, which may curve away at the sides.
  const roof = (r: Rect) => p.ceiling(Math.max(0, Math.min(...corners(r).map(p.inset)))) - 0.02;
  if (coil) {
    const box = { x: coil.x, y: coil.y, w: coil.r * 2 + 3, h: coil.r * 2 + 3 };
    const top = roof(box);
    if (design.inside.nfc)
      out.sheet([within(p, box, 6)], top - 0.5, top - 0.38, skin('antenna'), box, { floor: film });
    out.sheet([circle(coil.x, coil.y, coil.r + 0.3, 40)], top - 0.4, top - 0.3, film, box);
    winding(out, coil, top - 0.02);
    if (design.year >= 2020 && design.inside.wireless >= 15) magnets(out, coil, top - 0.4);
  }
  if (loop) {
    const top = roof(loop);
    const ring = [loopOf(loop, 5), holeOf(grown(loop, -8.4), 2)];
    out.sheet(ring, top - 0.3, top - 0.18, skin('antenna'), loop);
  }
  const { reader } = cameraLayout(design);
  if (reader) buildReader(out, reader, roof({ ...reader, w: reader.r * 2, h: reader.r * 2 }));
}

/** Fingerprint reader on the back, on the end of its cable. */
function buildReader(out: Batch, { x, y, r }: { x: number; y: number; r: number }, top: number) {
  const rim = r * 0.82;
  const face = top - 0.15;
  const steel = skin('metal', STEEL);
  out.turned(x, y, steel, 28, [r, top - 0.5], [r, top], [r * 0.85, top], [rim, face]);
  out.turned(x, y, skin('satin', BLACK), 24, [rim, face], [0, face]);
  out.ribbon(skin('flex', AMBER), 5, [x, y, top - 0.55], [x, y - r - 9, top - 0.55]);
}

/** One long copper wire wound from the outside in. */
function winding(out: Batch, coil: { x: number; y: number; r: number }, top: number) {
  const pitch = 1.02;
  const turns = Math.floor((coil.r * 0.56) / pitch);
  const sides = 44;
  const high = 0.17;
  const path = Array.from({ length: turns * sides + 1 }, (_, i): Triple => {
    const a = (i / sides) * Math.PI * 2;
    const r = coil.r - 0.6 - (i / sides) * pitch;
    return [coil.x + Math.cos(a) * r, coil.y + Math.sin(a) * r, top - high];
  });
  const wire = skin('shiny', COPPER);
  out.tube(wire, pitch * 0.45, high, 6, ...path);
  // The inner end comes back out underneath.
  const [x, y] = path.at(-1)!;
  const z = top - high * 2.2;
  const foot = coil.y - coil.r;
  out.tube(
    wire,
    0.4,
    0.1,
    5,
    [x, y, z],
    [x + 1, coil.y - coil.r * 0.5, z],
    [coil.x + 4, foot - 1, z],
  );
}

/** A ring of small magnets that lines the charger up. */
function magnets(out: Batch, coil: { x: number; y: number; r: number }, z: number) {
  const count = 18;
  const arc = (r: number, from: number, to: number) =>
    Array.from({ length: 5 }, (_, i) => {
      const a = from + ((to - from) * i) / 4;
      return { x: coil.x + Math.cos(a) * r, y: coil.y + Math.sin(a) * r };
    });
  const bounds = { x: coil.x, y: coil.y, w: coil.r * 2 + 6, h: coil.r * 2 + 6 };
  for (let i = 0; i < count; i++) {
    const a = ((i + 0.08) / count) * Math.PI * 2;
    const b = ((i + 0.92) / count) * Math.PI * 2;
    const loop = [...arc(coil.r + 2.6, a, b), ...arc(coil.r + 0.9, b, a)];
    out.sheet([loop], z, z + 0.3, skin('metal', '#94979d'), bounds);
  }
}

function buildScrews(out: Batch, p: Plan) {
  const { z, tall } = p.board;
  const steel = skin('shiny', '#d5d6d9');
  const long = Math.min(2.4, z - p.base - 0.05);
  for (const s of screwsOf(p)) {
    const top = z + 0.75 * tall;
    out.turned(s.x, s.y, steel, 10, [0.8, z - long], [0.8, z]);
    out.turned(
      s.x,
      s.y,
      skin('screw'),
      18,
      [0.9, z],
      [1.55, z],
      [1.55, top - 0.15],
      [1.4, top],
      [0, top],
    );
  }
}

/* ---------------------------------------------------------------- assembly */

/**
 * How far each layer travels towards the back, in millimetres. The shields go
 * furthest, so that the chips can be seen past them.
 */
const AWAY = {
  midframe: 0,
  cooling: 12,
  board: 25,
  cameras: 37,
  battery: 38,
  screws: 50,
  fan: 50,
  cover: 66,
  lids: 74,
};

let painted: { key: string; material: MeshStandardMaterial } | null = null;

/** Painting takes a while, so an unchanged picture is used again. */
function materialFor(p: Plan): MeshStandardMaterial {
  const { design: d, cavity, battery, main, sub } = p;
  const boards = [main, sub].map(
    (b) => b && [b.add, b.cut, b.taken, b.screws, b.cans, b.given, b.reader],
  );
  // Letters painted before the font arrived are painted again once it has.
  const font = document.fonts.check(FONT);
  const key = JSON.stringify([
    font,
    d.name,
    d.year,
    d.inside,
    d.frame.colour,
    cavity,
    battery,
    boards,
  ]);
  if (painted?.key === key) return painted.material;
  const a = new Atlas();
  paintParts(a);
  paintSheets(a);
  paintMidframe(a, p);
  paintBattery(a, p);
  paintChips(a, d);
  paintBoard(a, main);
  if (sub) paintBoard(a, sub);
  painted = { key, material: a.material() };
  return painted.material;
}

export function buildInside(design: PhoneDesign, shape: BodyShape): Inside {
  const p = plan(design, shape);
  const parts = Object.fromEntries(Object.keys(AWAY).map((k) => [k, new Batch()])) as Record<
    keyof typeof AWAY,
    Batch
  >;
  buildMidframe(parts.midframe, p);
  buildCooling(parts.cooling, p);
  const { z, thick, tall } = p.board;
  buildBoard(parts.board, parts.lids, p.main, z, thick, tall);
  if (p.sub) buildBoard(parts.board, parts.lids, p.sub, z, thick, tall);
  buildBottom(parts.board, parts.battery, p);
  buildBattery(parts.battery, p);
  buildCameras(parts.cameras, p);
  buildCover(parts.cover, p);
  buildScrews(parts.screws, p);
  if (p.fan) buildFan(parts.fan, p, p.fan);

  const material = materialFor(p);
  const group = new Group();
  const layers = Object.entries(AWAY).flatMap(([name, back]) => {
    const batch = parts[name as keyof typeof AWAY];
    if (batch.empty) return [];
    const object = new Mesh(batch.build(), material);
    object.name = name;
    group.add(object);
    return [{ object, away: -back }];
  });
  return {
    group,
    layers,
    setApart(t) {
      // Inner layers set off a little later, so the stack opens from the back.
      for (const { object, away } of layers)
        object.position.z = away * Math.pow(t, 1.6 + (0.6 * away) / AWAY.lids);
    },
  };
}

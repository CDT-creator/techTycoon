import { catalog, type ChoiceGroup, choices } from './catalog';
import type {
  Amount,
  Chip,
  Cooling,
  Glass,
  Lens,
  Material,
  Modem,
  Option,
  Panel,
  Resolution,
  Selfie,
} from './catalog/types';
import { type CameraLayout, cameraLayout, type EdgeKind, edgeLayout } from './layout';
import type { PhoneDesign } from './types';

/**
 * What a design would really be like: size, weight, cost, battery life, heat, and
 * scores with their reasons. Pure and fast enough to run on every slider move.
 *
 * `measure` turns a design into plain numbers once. Cost, scores and problems all
 * read those numbers, so they can never disagree with each other.
 */
export type ScoreId = 'speed' | 'screen' | 'camera' | 'battery' | 'build' | 'comfort' | 'extras';

export interface Reason {
  text: string;
  effect: number;
}
/** 0 to 100. The effects are whole numbers and sum exactly to the value. */
export interface Score {
  value: number;
  reasons: Reason[];
}
/** The part of the design a problem belongs to, which is also the menu that solves it. */
export type ProblemGroup =
  | 'body'
  | 'frame'
  | 'back'
  | 'display'
  | 'front'
  | 'camera'
  | 'details'
  | 'inside'
  | 'brand'
  | 'box';
export interface Problem {
  /** 'stop': cannot be built. 'warn': buyers will complain. 'tip': could be better. */
  level: 'stop' | 'warn' | 'tip';
  /** Always the same for the same kind of problem; the numbers are in `detail`. */
  title: string;
  detail: string;
  group: ProblemGroup;
  fix?: { label: string; apply(d: PhoneDesign): PhoneDesign };
}
export interface Figures {
  cost: { total: number; lines: { label: string; amount: number }[] };
  /** Grams. */
  weight: number;
  /** The least thickness in mm that the insides need. */
  thinnest: number;
  /** Cubic centimetres inside the shell. */
  space: { used: number; total: number; lines: { id: string; label: string; volume: number }[] };
  battery: { hours: number };
  /** Share of peak speed kept in a long game, and degrees Celsius at the back. */
  heat: { held: number; skin: number };
  scores: Record<ScoreId, Score>;
  overall: Score;
  problems: Problem[];
}

/** Ends and steps for every slider. Fixes never go outside them. */
export const limits = {
  width: { min: 46, max: 90, step: 0.5 },
  height: { min: 90, max: 185, step: 0.5 },
  thickness: { min: 4.5, max: 20, step: 0.1 },
  radius: { min: 1, max: 24, step: 0.5 },
  backCurve: { min: 0, max: 1, step: 0.05 },
  patternStrength: { min: 0, max: 1, step: 0.05 },
  brightness: { min: 150, max: 6000, step: 10 },
  bezelSide: { min: 0.8, max: 12, step: 0.1 },
  bezelTop: { min: 0.8, max: 30, step: 0.1 },
  bezelBottom: { min: 0.8, max: 50, step: 0.1 },
  curve: { min: 0, max: 1, step: 0.05 },
  bump: { min: 0, max: 6, step: 0.1 },
  scale: { min: 0.7, max: 1.4, step: 0.05 },
  battery: { min: 500, max: 10000, step: 50 },
  logoSize: { min: 0.5, max: 2, step: 0.05 },
  room: { min: 0, max: 1, step: 0.05 },
} satisfies Record<string, { min: number; max: number; step: number }>;

// ---------------------------------------------------------------- small helpers

type Curve = readonly (readonly [x: number, y: number])[];

/** The height at x of a line drawn through the points. Level beyond both ends. */
function along(x: number, ...curve: Curve): number {
  let [x0, y0] = curve[0]!;
  if (x <= x0) return y0;
  for (const [x1, y1] of curve) {
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1);
    [x0, y0] = [x1, y1];
  }
  return y0;
}
const clamp = (n: number, { min, max }: { min: number; max: number }) =>
  Math.min(max, Math.max(min, n));
const share = (n: number) => clamp(n, { min: 0, max: 1 });
const round = (n: number, places = 0) => Math.round(n * 10 ** places) / 10 ** places;
/** Up to the next step of 0.1, ignoring rounding dust. */
const up = (n: number) => Math.ceil(n * 10 - 1e-6) / 10;
const total = (list: number[]) => list.reduce((a, b) => a + b, 0);

function once<T>(make: () => T): () => T {
  let made: { value: T } | undefined;
  return () => (made ??= { value: make() }).value;
}

/** Finds by id, or the first of the list for ids from an old save. */
function finder<T extends { id: string }>(list: T[]): (id: string) => T {
  const map = new Map(list.map((item) => [item.id, item]));
  return (id) => map.get(id) ?? list[0]!;
}
const find = {
  chip: finder(catalog.chips),
  panel: finder(catalog.panels),
  resolution: finder(catalog.resolutions),
  glass: finder(catalog.glasses),
  lens: finder(catalog.lenses),
  selfie: finder(catalog.selfies),
  frame: finder(catalog.frames),
  back: finder(catalog.backs),
  cooling: finder(catalog.coolings),
  modem: finder(catalog.modems),
  stock: finder(catalog.stocks),
  boxItem: finder(catalog.boxItems),
};
const choiceFinders = Object.fromEntries(
  Object.entries(choices).map(([group, list]) => [group, finder(list)]),
) as Record<ChoiceGroup, (id: string) => Option>;
const choice = (group: ChoiceGroup, id: string) => choiceFinders[group](id);

/** The step of a ladder that covers an amount. */
const amount = (list: Amount[], value: number) =>
  list.find((a) => a.value >= value - 1e-9) ?? list[list.length - 1]!;

// ------------------------------------------------------- what is usual in a year

const FIRST = 2007;
const LAST = 2026;

/** A good, ordinary phone of each year, read along these lines. */
// prettier-ignore
const usualLines = {
  /** Inches */
  diagonal: [[2007, 3], [2010, 3.7], [2013, 4.7], [2016, 5.3], [2019, 6.2], [2022, 6.4], [2026, 6.5]],
  thickness: [[2007, 12.5], [2010, 11], [2013, 9], [2016, 7.7], [2020, 8.2], [2026, 7.9]],
  weight: [[2007, 122], [2010, 132], [2013, 138], [2016, 152], [2019, 178], [2022, 190], [2026, 192]],
  battery: [[2007, 1150], [2010, 1450], [2013, 2300], [2016, 3000], [2019, 3900], [2022, 4600], [2026, 5200]],
  ram: [[2007, 0.125], [2010, 0.5], [2013, 1.75], [2016, 3.5], [2019, 5.5], [2022, 7], [2026, 8.5]],
  storage: [[2007, 3], [2010, 12], [2013, 24], [2016, 48], [2019, 112], [2022, 176], [2026, 256]],
  ppi: [[2007, 165], [2010, 240], [2013, 340], [2016, 420], [2026, 430]],
  refresh: [[2007, 60], [2017, 60], [2020, 80], [2022, 105], [2026, 120]],
  brightness: [[2007, 300], [2012, 400], [2016, 550], [2020, 850], [2023, 1300], [2026, 1800]],
  charge: [[2007, 4], [2011, 5], [2014, 10], [2018, 20], [2021, 33], [2026, 45]],
  generation: [[2007, 2.6], [2010, 3.2], [2013, 3.8], [2016, 4.2], [2019, 4.4], [2021, 4.9], [2026, 5.2]],
  /** Share of the front that lights up. */
  front: [[2007, 0.46], [2010, 0.56], [2013, 0.66], [2016, 0.71], [2019, 0.85], [2022, 0.89], [2026, 0.92]],
  feel: [[2007, 0.36], [2012, 0.48], [2016, 0.62], [2020, 0.68], [2026, 0.74]],
  toughness: [[2007, 0.56], [2012, 0.52], [2018, 0.5], [2026, 0.56]],
  /** Average watts in mixed use. */
  screenDrain: [[2007, 0.2], [2013, 0.33], [2016, 0.38], [2019, 0.46], [2022, 0.55], [2026, 0.62]],
  chipDrain: [[2007, 0.4], [2013, 0.36], [2019, 0.32], [2026, 0.33]],
  radioDrain: [[2007, 0.2], [2013, 0.22], [2019, 0.21], [2026, 0.21]],
} satisfies Record<string, Curve>;

/** Everything else that is always on: touch, sensors, sound. Watts. */
const REST = 0.11;
const VOLTS = 3.82;
/** Watt-hours a battery really gives out. */
const energy = (mAh: number) => (mAh * VOLTS * 0.94) / 1000;

/** The best part on sale in a year, by one figure. */
function best<T extends { year: number }>(list: T[], year: number, figure: (item: T) => number) {
  return Math.max(...list.filter((item) => item.year <= year).map(figure), 0);
}
const picture = (p: Panel) => p.contrast * 0.4 + p.colour * 0.6;
const zooms = catalog.lenses.filter((l) => l.type === 'tele' || l.type === 'periscope');

function describeYear(year: number) {
  const line = Object.fromEntries(
    Object.entries(usualLines).map(([key, curve]) => [key, along(year, ...curve)]),
  ) as Record<keyof typeof usualLines, number>;
  const lens = (type: Lens['type']) =>
    best(
      catalog.lenses.filter((l) => l.type === type),
      year,
      (l) => l.quality,
    );
  return {
    year,
    ...line,
    hours: energy(line.battery) / (line.screenDrain + line.chipDrain + line.radioDrain + REST),
    best: {
      single: best(catalog.chips, year, (c) => c.single),
      multi: best(catalog.chips, year, (c) => c.multi),
      graphics: best(catalog.chips, year, (c) => c.graphics),
      picture: best(catalog.panels, year, picture),
      wide: lens('wide'),
      ultrawide: lens('ultrawide'),
      zoom: best(zooms, year, (l) => l.quality),
      selfie: best(catalog.selfies, year, (s) => s.quality),
    },
  };
}
export type Typical = ReturnType<typeof describeYear>;
const years = Array.from({ length: LAST - FIRST + 1 }, (_, i) => describeYear(FIRST + i));

/** What buyers are used to in a year. Years outside the timeline use its nearest end. */
export const typical = (year: number): Typical =>
  years[clamp(Math.round(year), { min: FIRST, max: LAST }) - FIRST]!;

// ------------------------------------------------------------ measuring a design

type Look = Material['look'];
/** Thickness of the walls and of the back cover, in mm. */
// prettier-ignore
const WALL: Record<Look, number> = {
  plastic: 1.6, metal: 1.4, glass: 1.8, ceramic: 1.8, leather: 1.8,
  wood: 2, carbon: 1.3, fabric: 1.8, rubber: 2.6,
};
// prettier-ignore
const COVER: Record<Look, number> = {
  plastic: 0.95, metal: 0.75, glass: 0.6, ceramic: 0.65, leather: 1,
  wood: 1.2, carbon: 0.55, fabric: 1, rubber: 1,
};
/** How much a frame resists bending for its toughness. */
// prettier-ignore
const STIFF: Record<Look, number> = {
  plastic: 0.72, metal: 1, glass: 0.8, ceramic: 1.1, leather: 0.5,
  wood: 0.6, carbon: 1.1, fabric: 0.5, rubber: 0.65,
};
/** Watt-hours in each cubic centimetre of battery. */
// prettier-ignore
const DENSITY: Curve = [[2007, 0.38], [2010, 0.42], [2013, 0.48], [2016, 0.54], [2019, 0.58], [2022, 0.62], [2024, 0.7], [2026, 0.8]];
/** Grams in each cubic centimetre of battery. */
const BATTERY_WEIGHT = 2.45;
/** The circuit board, in cm3, and the depth it takes up in mm. */
// prettier-ignore
const BOARD: Curve = [[2007, 14], [2010, 12], [2013, 10.8], [2026, 10.2]];
// prettier-ignore
const BOARD_DEPTH: Curve = [[2007, 4.4], [2010, 3.8], [2013, 3], [2020, 2.7], [2026, 2.4]];
/** Share of the inside that can really be filled. */
// prettier-ignore
const PACKING: Curve = [[2007, 0.82], [2013, 0.84], [2026, 0.88]];
/** Body thickness each opening needs, in mm. */
const PORT_HEIGHT = { barrel: 6, mini: 6.6, micro: 5, reversible: 4.9, magnetic: 4, none: 0 };
const SOCKET_HEIGHT = 5.9;
const STYLUS = { height: 6.8, length: 125 };

// prettier-ignore
const PORT_SPACE = { barrel: 0.6, mini: 0.8, micro: 0.45, reversible: 0.5, magnetic: 0.4, none: 0 };
const SPEAKER_SPACE = { mono: 0.9, stereo: 2, quad: 3.6 };
const HAPTIC_SPACE = { none: 0, basic: 0.3, precise: 0.8 };
const BUTTON_SPACE = { none: 0, round: 0.8, pill: 0.5, touch: 0.1, trackball: 1.2, keys: 2.2 };
const KEY_SPACE = { none: 0.2, mute: 0.3, action: 0.3, camera: 0.4, both: 0.5 };
// prettier-ignore
const READER_SPACE = { pin: 0, home: 0.15, rear: 0.15, side: 0.1, underScreen: 0.35, face: 0.9, faceAndUnder: 1.25 };
const SEAL_SPACE = { none: 0, splash: 0.2, ip67: 0.4, ip68: 0.6 };

/** Cross-section trimmed off by the rounded edges, in mm2. The same curves as three/phone/shape.ts. */
function trimmed(d: PhoneDesign, t: number): number {
  const rounded = (reach: number, drop: number) => 0.2146 * reach * drop;
  const cut = (reach: number, drop: number) => 0.5 * reach * drop;
  const small = rounded(0.55, 0.55);
  const base = {
    flat: [small, small],
    round: [rounded(t * 0.42, t * 0.42), rounded(t * 0.42, t * 0.42)],
    chamfer: [cut(0.7, 0.7), cut(0.7, 0.7)],
    bevel: [small, cut(t * 0.24, t * 0.34)],
    waterfall: [rounded(4.6, t * 0.36), rounded(4.6, t * 0.36)],
  }[d.body.profile];
  const { curve } = d.display;
  const { backCurve } = d.body;
  const front = curve > 0.02 ? rounded(1.2 + curve * 5, t * (0.1 + curve * 0.3)) : 0;
  const back = backCurve > 0.02 ? rounded(1.2 + backCurve * 9, t * (0.1 + backCurve * 0.34)) : 0;
  return Math.max(base[0]!, front) + Math.max(base[1]!, back);
}

/** Area of a rectangle with soft corners. */
const faceArea = (w: number, h: number, r: number) => w * h - 0.62 * Math.max(r, 0) ** 2;

export interface Facts {
  d: PhoneDesign;
  year: number;
  usual: Typical;
  chip: Chip;
  panel: Panel;
  resolution: Resolution;
  glass: Glass;
  lenses: Lens[];
  selfie: Selfie;
  frame: Material;
  back: Material;
  cooling: Cooling;
  modem: Modem;
  /** The body, kept inside the limits so a damaged save still adds up. */
  body: { width: number; height: number; thickness: number; radius: number; bump: number };
  /** mAh */
  battery: number;
  screen: {
    width: number;
    height: number;
    area: number;
    diagonal: number;
    ppi: number;
    front: number;
  };
  space: Figures['space'];
  /** The largest battery that would fit, in mAh. Can be negative. */
  batteryRoom: number;
  /** Least thickness in mm for each thing that could be in the way. */
  needs: Record<'layers' | 'space' | 'camera' | 'port' | 'socket' | 'stylus', number>;
  /** How deep the lenses reach, counted from the front, in mm. */
  lensReach: number;
  fits: boolean;
  /** Where the lenses go. Worked out the first time it is needed. */
  camera(): CameraLayout;
  weight: number;
  /** 0 to about 1.5; below BENDS it may bend in a pocket. */
  strength: number;
  /** Watts at full load, and watts the phone can shed. */
  load: number;
  carry: number;
  heat: Figures['heat'];
  drains: { screen: number; chip: number; radio: number };
  hours: number;
}

/** Below this strength a phone may bend in a pocket. */
const BENDS = 0.34;

export function measure(d: PhoneDesign): Facts {
  const usual = typical(d.year);
  const { year } = usual;
  const { inside, details, display } = d;
  const chip = find.chip(inside.chip);
  const panel = find.panel(display.panel);
  const resolution = find.resolution(display.resolution);
  const glass = find.glass(display.glass);
  // A damaged save can hold no lens at all; the figures then use the simplest one.
  const lenses = d.camera.lenses.length ? d.camera.lenses.map(find.lens) : [catalog.lenses[0]!];
  const selfie = find.selfie(d.front.selfie);
  const frame = find.frame(d.frame.material);
  const back = find.back(d.back.material);
  const cooling = find.cooling(inside.cooling);
  const modem = find.modem(inside.modem);

  const width = clamp(d.body.width, limits.width);
  const height = clamp(d.body.height, limits.height);
  const thickness = clamp(d.body.thickness, limits.thickness);
  const radius = clamp(d.body.radius, { min: 0, max: width / 2 });
  const bump = clamp(d.camera.bump, limits.bump);
  const battery = clamp(inside.battery, limits.battery);
  const area = faceArea(width, height, radius) / 100;
  const around = 2 * (width + height) - 1.5 * radius;

  // Shell
  const older = along(year, [2007, 1.2], [2016, 1]);
  const wall = WALL[frame.look] * older;
  const cover = COVER[back.look] * older;
  const pane = glass.id === 'acrylic' ? 1.1 : along(year, [2007, 1], [2012, 0.8], [2018, 0.65]);
  // Armour stands proud of the screen, to keep it off the ground.
  const lip = frame.look === 'rubber' ? 1.4 : 0;
  const front = lip + pane + panel.thickness + along(year, [2007, 0.5], [2014, 0.25], [2020, 0.12]);
  /** The stiff sheet everything is screwed to. */
  const plate = along(year, [2007, 0.25], [2016, 0.38]);
  const inner = faceArea(width - wall * 2, height - wall * 2, radius - wall) / 100;
  const packing = along(year, ...PACKING);
  const roomAt = (t: number) =>
    (Math.max(0, inner * (t - front - cover - plate) - (trimmed(d, t) * around * 0.8) / 100) *
      packing) /
    10;

  // Insides
  const perMah = (VOLTS / 1000 / along(year, ...DENSITY)) * (inside.charge >= 100 ? 1.08 : 1);
  const cameraSpace = total(
    lenses.map((l) => {
      const side = l.type === 'periscope' ? [23, 12] : [11.5, 11.5];
      return (side[0]! * side[1]! * l.ring ** 2 * Math.max(2, l.depth - bump)) / 1000;
    }),
  );
  const charging =
    PORT_SPACE[details.port] +
    inside.charge * 0.006 +
    (inside.wireless ? 0.8 + inside.wireless * 0.01 : 0);
  const board =
    along(year, ...BOARD) +
    Math.max(0, modem.generation - 4) * 0.6 +
    Math.max(0, modem.power - 1.2) * 1.2 +
    (inside.nfc ? 0.15 : 0) +
    (inside.infrared ? 0.1 : 0);
  const spaceLines = [
    { id: 'battery', label: 'Battery', volume: battery * perMah },
    { id: 'board', label: 'Board, chip and radio', volume: board },
    {
      id: 'cameras',
      label: 'Cameras',
      volume: cameraSpace + (d.camera.flash === 'ring' ? 0.2 : 0),
    },
    { id: 'cooling', label: 'Cooling', volume: (cooling.thickness * inner) / 20 },
    {
      id: 'sound',
      label: 'Speakers and buzzer',
      volume: SPEAKER_SPACE[inside.speakers] + HAPTIC_SPACE[inside.haptics],
    },
    { id: 'charging', label: 'Charging', volume: charging },
    { id: 'socket', label: 'Headphone socket', volume: details.headphone ? 0.7 : 0 },
    { id: 'stylus', label: 'Stylus', volume: details.stylus ? 2.4 : 0 },
    {
      id: 'front',
      label: 'Front camera and unlock',
      volume:
        (selfie.megapixels ? 0.15 + selfie.quality * 0.0035 : 0) + READER_SPACE[inside.unlock],
    },
    {
      id: 'keys',
      label: 'Keys and buttons',
      volume: BUTTON_SPACE[d.front.button] + KEY_SPACE[details.sideKey],
    },
    { id: 'tray', label: 'SIM tray', volume: details.simTray ? 0.45 : 0 },
    { id: 'seals', label: 'Water seals', volume: SEAL_SPACE[inside.water] },
    {
      id: 'logo',
      label: 'Lit logo',
      volume: d.brand.place !== 'none' && d.brand.finish === 'glow' ? 0.25 : 0,
    },
  ]
    .map((line) => ({ ...line, volume: round(line.volume, 2) }))
    .filter((line) => line.volume > 0);
  const used = round(total(spaceLines.map((l) => l.volume)), 2);
  const room = round(roomAt(thickness), 2);

  // Thickness
  const lensReach = front + Math.max(...lenses.map((l) => l.depth));
  const needs = {
    layers: front + cover + plate + cooling.thickness + along(year, ...BOARD_DEPTH),
    space: thicknessFor(used, roomAt),
    camera: lensReach - bump,
    port: PORT_HEIGHT[details.port],
    socket: details.headphone ? SOCKET_HEIGHT : 0,
    stylus: details.stylus ? STYLUS.height : 0,
  };

  // Weight
  // Heavy metals are cut thinner.
  const rim = (around * wall * thickness * (frame.density > 5 ? 0.42 : 0.7)) / 1000;
  const bulk = (id: string) => spaceLines.find((l) => l.id === id)?.volume ?? 0;
  const weight =
    rim * frame.density +
    ((area * plate) / 10) * 2.7 +
    ((area * cover) / 10) * back.density +
    ((area * pane) / 10) * (glass.id === 'acrylic' ? 1.2 : 2.5) +
    ((area * panel.thickness) / 10) * 1.35 +
    bulk('battery') * BATTERY_WEIGHT +
    board * along(year, [2007, 1.2], [2016, 1.8], [2026, 2.1]) +
    (cameraSpace + bulk('sound') + bulk('charging') + bulk('socket')) * 1.9 +
    ((bump * (cameraSpace > 0 ? 9 * lenses.length : 0)) / 100) * 2.6 +
    (used - bulk('battery') - board) * 0.25 +
    cooling.weight +
    5;

  // Heat. The watts a phone can shed are what takes its back to its limit.
  const load = chip.power + modem.power * 0.3;
  const carry =
    cooling.watts * (0.7 + (0.3 * area) / 108) +
    area / 120 +
    back.heat * 1.2 +
    frame.heat * 0.5 +
    (thickness - 8) * 0.12;
  const strain = load / Math.max(carry, 0.3);
  // The last bit of speed costs the most watts, so speed falls more slowly than power.
  const held = Math.min(1, strain ** -0.5);
  const skin = 25 + 18 * Math.min(strain, 1) + 8 * (1 - held);

  // Screen and battery life
  const across = Math.max(10, width - display.bezelSide * 2);
  const tall = Math.max(10, height - display.bezelTop - display.bezelBottom);
  const lit = (across * tall) / 100;
  const refreshCost = 1 + Math.max(0, display.refresh - 60) * 0.0045;
  const glare = 0.82 + 0.2 * Math.sqrt(clamp(display.brightness, limits.brightness) / 500);
  const drains = {
    screen:
      lit * 0.0041 * panel.power * resolution.power * refreshCost * glare +
      (year < 2013 ? 0.09 : 0.03),
    chip: 0.1 + chip.power * 0.02 + 0.3 * (chip.node / 65) ** 0.6,
    radio: 0.03 + modem.power * 0.15,
  };
  const hours =
    energy(battery) /
    (drains.screen + drains.chip + drains.radio + REST + (back.id === 'glassShifting' ? 0.03 : 0));

  return {
    d,
    year,
    usual,
    chip,
    panel,
    resolution,
    glass,
    lenses,
    selfie,
    frame,
    back,
    cooling,
    modem,
    body: { width, height, thickness, radius, bump },
    battery,
    screen: {
      width: across,
      height: tall,
      area: lit,
      diagonal: Math.hypot(across, tall) / 25.4,
      ppi: resolution.across / (across / 25.4),
      front: lit / area,
    },
    space: { used, total: room, lines: spaceLines },
    batteryRoom: (room - (used - bulk('battery'))) / perMah,
    needs,
    lensReach,
    fits: Math.max(...Object.values(needs)) <= thickness + 1e-6,
    camera: once(() => cameraLayout(d)),
    weight,
    strength: frame.toughness * STIFF[frame.look] * (thickness / 7.5) ** 2 * (150 / height),
    load,
    carry,
    heat: { held, skin },
    drains,
    hours,
  };
}

/** The thickness at which the inside is just large enough. `roomAt` grows with thickness. */
function thicknessFor(used: number, roomAt: (t: number) => number): number {
  let low = 0;
  let high = 80;
  for (let i = 0; i < 24; i++) {
    const middle = (low + high) / 2;
    if (roomAt(middle) < used) low = middle;
    else high = middle;
  }
  return high;
}

// ----------------------------------------------------------------- words

const NBSP = '\u00a0';
const thousands = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');
const mm = (n: number) => `${round(n, 1)}${NBSP}mm`;
const mAh = (n: number) => `${thousands(n)}${NBSP}mAh`;
const watts = (n: number) => `${n}${NBSP}W`;
const percent = (n: number) => `${Math.round(n * 100)}%`;
const gigabytes = (n: number) => (n < 1 ? `${round(n * 1024)}${NBSP}MB` : `${n}${NBSP}GB`);
const hoursOf = (n: number) => `${Math.max(1, Math.round(n))} hour${Math.round(n) > 1 ? 's' : ''}`;
/** A catalogue name in the middle of a sentence: "Flexible OLED" but "IPS LCD". */
const inline = (name: string) =>
  /^[A-Z][A-Z0-9]/.test(name) ? name : name[0]!.toLowerCase() + name.slice(1);
const article = (noun: string) => `${/^[aeiou]/i.test(noun) ? 'an' : 'a'} ${noun}`;
const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);

/** "50 MP ultrawide" can stand alone, "12 MP 2x zoom" needs the word lens after it. */
const lensName = (l: Lens) =>
  /(ultrawide|periscope|sensor|scanner|microscope)$/.test(l.name)
    ? inline(l.name)
    : `${inline(l.name)} lens`;
/** "A heat pipe", but just "graphene film". */
const coolingName = (c: Cooling) =>
  ['foil', 'graphiteStack', 'graphene'].includes(c.id) ? inline(c.name) : article(inline(c.name));

/** Picks the text of the first step the number reaches. Best step first. */
function say(n: number, ...steps: [least: number, text: string][]): string {
  return (steps.find(([least]) => n >= least) ?? steps[steps.length - 1]!)[1];
}

// ----------------------------------------------------------------- cost

function costOf(f: Facts): Figures['cost'] {
  const { d, year, usual, screen } = f;
  const { inside, details, display, box } = d;
  const pay = (group: ChoiceGroup, id: string) => choice(group, id).cost;
  const batteryCost = energy(f.battery) * along(year, [2007, 0.6], [2014, 0.38], [2026, 0.26]);
  // Wide borders and flat glass are easy. Every tenth of a millimetre below 2 costs more.
  const borders = Math.max(0, 2 - Math.min(display.bezelSide, display.bezelBottom)) * 5;
  const lines: [string, number][] = [
    ['Chip', f.chip.cost],
    [
      'Memory and storage',
      amount(catalog.ram, inside.ram).cost + amount(catalog.storage, inside.storage).cost,
    ],
    [
      'Screen',
      f.panel.cost * (0.55 + 0.45 * Math.min(2, screen.diagonal / usual.diagonal)) +
        f.resolution.cost +
        f.glass.cost +
        amount(catalog.refresh, display.refresh).cost +
        pay('cutout', display.cutout) +
        borders +
        display.curve * 6,
    ],
    [
      'Cameras',
      total(f.lenses.map((l) => l.cost)) +
        f.selfie.cost +
        pay('arrangement', d.camera.arrangement) +
        pay('housing', d.camera.housing) +
        pay('flash', d.camera.flash),
    ],
    [
      'Battery and charging',
      batteryCost +
        amount(catalog.charge, inside.charge).cost +
        amount(catalog.wireless, inside.wireless).cost +
        pay('port', details.port),
    ],
    [
      'Frame and back',
      f.frame.cost +
        f.back.cost +
        pay('profile', d.body.profile) +
        pay('finish', d.frame.finish) +
        pay('finish', d.back.finish) +
        pay('pattern', d.back.pattern) +
        d.body.backCurve * 2,
    ],
    ['Radio', f.modem.cost + (inside.nfc ? 0.9 : 0) + (details.simTray ? 0.35 : 0)],
    [
      'Sound, sensors and keys',
      pay('speakers', inside.speakers) +
        pay('haptics', inside.haptics) +
        pay('unlock', inside.unlock) +
        pay('frontButton', d.front.button) +
        pay('sideKey', details.sideKey) +
        pay('grille', details.grille) +
        (details.headphone ? 0.8 : 0) +
        (details.stylus ? 5.5 : 0) +
        (inside.infrared ? 0.4 : 0),
    ],
    ['Cooling and water seals', f.cooling.cost + pay('water', inside.water)],
    [
      'Assembly and logo',
      4 +
        f.lenses.length * 0.8 +
        (d.brand.place === 'none' ? 0 : pay('logoFinish', d.brand.finish)) +
        along(year, [2007, 0], [2026, 3]),
    ],
    [
      'Box and contents',
      find.stock(box.stock).cost +
        pay('boxStyle', box.style) +
        pay('boxArt', box.art) +
        pay('boxPattern', box.pattern) +
        pay('boxPrint', box.print) +
        pay('tray', box.tray) +
        pay('seal', box.seal) +
        (box.ribbon ? 0.15 : 0) +
        box.room * 0.4 +
        total(box.contents.map((id) => find.boxItem(id).cost)),
    ],
  ];
  const rounded = lines.map(([label, n]) => ({ label, amount: round(n, 2) }));
  return { total: round(total(rounded.map((l) => l.amount)), 2), lines: rounded };
}

// ----------------------------------------------------------------- scores

type Points = [effect: number, text: string];

/** Whole points that add up exactly. Leaves out what makes no difference, down to three. */
function tally(points: (Points | false)[]): Score {
  const reasons = points
    .filter((p) => p !== false)
    .map(([effect, text]) => ({ text, effect: Math.round(effect) || 0 }))
    .sort((p, q) => q.effect - p.effect);
  while (reasons.length > 3) {
    const idle = reasons.findIndex((p) => p.effect === 0);
    if (idle < 0) break;
    reasons.splice(idle, 1);
  }
  const sum = total(reasons.map((p) => p.effect));
  // Past either end, the strongest reason gives way.
  if (sum > 100) reasons[0]!.effect -= sum - 100;
  if (sum < 0) reasons[reasons.length - 1]!.effect -= sum;
  return { value: clamp(sum, { min: 0, max: 100 }), reasons };
}

/** Share of the points for a part against the year's best. Each halving loses `loss`. */
const against = (value: number, top: number, loss: number) =>
  value <= 0 ? 0 : share(1 + Math.log2(Math.min(1, value / Math.max(top, 1e-6))) * loss);

/** How hard the chip works to fill the screen. Above 1, games drop frames. */
function strainOf(f: Facts, across = f.resolution.across): number {
  const pixels = (across * across * (f.screen.height / f.screen.width)) / 1e6;
  const able = 0.75 * f.chip.graphics ** 0.73;
  return (pixels * (f.d.display.refresh / 60)) / able;
}

function speed(f: Facts): Score {
  const { chip, usual, year, heat, body } = f;
  const { ram, storage } = f.d.inside;
  const pace = Math.min(
    1,
    0.6 * (chip.single / usual.best.single) + 0.4 * (chip.multi / usual.best.multi),
  );
  const play = Math.min(1, chip.graphics / usual.best.graphics);
  const memory = ram / usual.ram;
  const room = storage / usual.storage;
  const strain = strainOf(f);
  const kept = percent(heat.held);
  return tally([
    [
      46 * against(pace, 1, 0.2),
      say(
        pace,
        [0.93, `The ${chip.name} is as quick as any phone chip of ${year}.`],
        [0.7, `The ${chip.name} opens apps nearly as fast as the best chip of ${year}.`],
        [
          0.4,
          `The ${chip.name} is quick in daily use, at ${percent(pace)} of the speed of the year’s best.`,
        ],
        [0.18, `The ${chip.name} copes with daily use, but large apps open slowly.`],
        [
          0,
          `The ${chip.name} is slow. The best chip of ${year} is ${Math.round(1 / pace)} times faster.`,
        ],
      ),
    ],
    [
      18 * against(play, 1, 0.2),
      say(
        play,
        [0.88, `Its graphics match the best of ${year}, so any game runs.`],
        [0.55, 'Most games run well on high settings.'],
        [0.28, 'Games are fine on medium settings.'],
        [0.1, 'Games need their lowest settings.'],
        [0, 'Graphics are too weak for most games.'],
      ),
    ],
    [
      14 * share(0.7 + 0.3 * Math.log2(Math.max(memory, 0.01))),
      say(
        memory,
        [1.35, `${gigabytes(ram)} of memory keeps more apps open than most phones of ${year}.`],
        [0.85, `${gigabytes(ram)} of memory is what buyers expect in ${year}.`],
        [0.5, `${gigabytes(ram)} of memory is a little short for ${year}.`],
        [0, `${gigabytes(ram)} of memory is too little for ${year}, so apps keep reloading.`],
      ),
    ],
    [
      8 * share(0.7 + 0.25 * Math.log2(Math.max(room, 0.01))),
      say(
        room,
        [1.9, `${gigabytes(storage)} of storage is hard to fill.`],
        [0.7, `${gigabytes(storage)} of storage is enough for most people.`],
        [0.3, `${gigabytes(storage)} of storage fills up within a year or two.`],
        [0, `${gigabytes(storage)} of storage fills up in weeks.`],
      ),
    ],
    [
      14 - (1 - heat.held) * 50,
      heat.held < 0.85 && body.thickness < 7
        ? `At ${mm(body.thickness)} it is very thin, but the chip only holds ${kept} of its speed.`
        : say(
            heat.held,
            [0.985, `The ${chip.name} holds full speed for as long as you play.`],
            [0.85, `It keeps ${kept} of its speed in a long game.`],
            [0.68, `Once it is warm, it slows to ${kept} of its speed.`],
            [0, `It overheats in long games and drops to ${kept} of its speed.`],
          ),
    ],
    strain > 1 && [
      -8 * share(strain - 1),
      `Filling ${f.resolution.across} lines ${f.d.display.refresh} times a second is hard work for this chip.`,
    ],
  ]);
}

const CUTOUT: Record<PhoneDesign['display']['cutout'], Points> = {
  none: [3, 'No notch and no hole: the picture is whole.'],
  under: [3, 'The front camera hides under the screen, so nothing interrupts the picture.'],
  punchLeft: [-2, 'A small hole in the corner of the picture holds the front camera.'],
  punchCentre: [-2, 'A small hole for the front camera sits at the top of the picture.'],
  punchRight: [-2, 'A small hole for the front camera crowds the corner of the picture.'],
  teardrop: [-3, 'The teardrop notch looks like a cost saving.'],
  pill: [-4, 'The pill takes a bite out of the picture.'],
  smallNotch: [-4, 'The notch still breaks the top edge of the picture.'],
  notch: [-6, 'The wide notch cuts into films and games.'],
};

/** What the front glass does to the picture. */
function surfaceOf(f: Facts): Points | false {
  const { curve } = f.d.display;
  const bent = f.d.body.profile === 'waterfall' ? 1 : curve;
  if (bent > 0.4) return [-4 * bent, 'The curved edges tint the picture and catch reflections.'];
  if (f.glass.id === 'clearCoat') return [4, 'The low-reflection glass keeps black looking black.'];
  if (f.glass.id === 'paperGlass')
    return [-3, 'The paper-feel glass kills glare but softens detail.'];
  if (f.glass.id === 'acrylic') return [-2, 'Clear plastic over the screen looks slightly dull.'];
  return false;
}

function screenScore(f: Facts): Score {
  const { panel, screen, usual, year, d } = f;
  const { refresh, brightness, cutout } = d.display;
  const look = share(1 - (usual.best.picture - picture(panel)) * 1.35);
  const sharp = screen.ppi / usual.ppi;
  const light = brightness / usual.brightness;
  const smooth = refresh / usual.refresh;
  const extra = screen.front - usual.front;
  const size = `${round(screen.diagonal, 1)}${NBSP}inch`;
  const dots = `${Math.round(screen.ppi)} pixels per inch`;
  const name = inline(panel.name);
  return tally([
    [
      34 * look,
      say(
        look,
        [0.96, `The ${name} is as good as screens get in ${year}.`],
        [
          0.72,
          panel.kind === 'oled'
            ? `The ${name} has true blacks and rich colour.`
            : `The ${name} has clean colour. Black looks a little grey in the dark.`,
        ],
        [0.42, `The ${name} is fine, but better screens have richer colour.`],
        [0, `The ${name} looks pale next to the other phones of ${year}.`],
      ),
    ],
    [
      along(sharp, [0.3, 0], [0.6, 6], [0.85, 12], [1, 15], [1.25, 18]),
      say(
        sharp,
        [1.2, `At ${dots}, it is sharper than nearly any phone of ${year}.`],
        [0.85, `Text is crisp, at ${dots}.`],
        [0.6, `Small text looks a little soft, at ${dots}.`],
        [0, `You can pick out the dots, at ${dots}.`],
      ),
    ],
    [
      along(light, [0.3, 0], [0.6, 5], [1, 9], [1.6, 12], [3, 14]),
      say(
        light,
        [1.25, `At ${thousands(brightness)} nits it is easy to read in full sun.`],
        [0.75, `At ${thousands(brightness)} nits it can be read outdoors.`],
        [0.45, `At ${thousands(brightness)} nits it is hard to read in sunshine.`],
        [0, `At ${thousands(brightness)} nits it all but disappears in daylight.`],
      ),
    ],
    [
      along(smooth, [0.5, 1], [0.75, 5], [1, 9], [1.4, 12]),
      usual.refresh <= 61 && refresh <= 60
        ? `It runs at 60${NBSP}Hz, like every phone of ${year}.`
        : say(
            smooth,
            [1.15, `Scrolling at ${refresh}${NBSP}Hz is smoother than most phones of ${year}.`],
            [0.88, `Scrolling is smooth at ${refresh}${NBSP}Hz.`],
            [0.7, `At ${refresh}${NBSP}Hz, scrolling is not quite as smooth as its rivals.`],
            [0, `Scrolling at ${refresh}${NBSP}Hz looks jerky next to its rivals.`],
          ),
    ],
    [
      along(extra, [-0.3, 0], [-0.12, 4], [0, 9], [0.06, 13]) +
        along(screen.diagonal / usual.diagonal, [0.6, -5], [0.85, -1], [1, 0], [1.2, 2]),
      extra < -0.1
        ? `Wide borders leave only ${percent(screen.front)} of the front for the ${size} picture.`
        : screen.diagonal < usual.diagonal * 0.82
          ? `The ${size} picture is small for ${year}, though it fills ${percent(screen.front)} of the front.`
          : `The ${size} picture fills ${percent(screen.front)} of the front.`,
    ],
    (cutout !== 'none' || year >= 2018) && CUTOUT[cutout],
    surfaceOf(f),
  ]);
}

type LensType = Lens['type'];
const HELPER: Partial<Record<LensType, string>> = {
  depth: 'helps to blur the background in portraits',
  macro: 'takes real close-ups',
  mono: 'adds detail and takes true black and white',
};
/** The best lens of some kinds, if there is one. */
function bestLens(f: Facts, ...types: LensType[]): Lens | undefined {
  return f.lenses
    .filter((l) => types.includes(l.type))
    .reduce<Lens | undefined>((top, l) => (top && top.quality >= l.quality ? top : l), undefined);
}
/** Lenses that are only there to raise the count. */
const fillers = (f: Facts) =>
  f.lenses.filter((l) => l.type in HELPER && l.quality < 10 && f.year >= 2018);

function camera(f: Facts): Score {
  const { usual, year, selfie, d } = f;
  const main = bestLens(f, 'wide');
  const wide = bestLens(f, 'ultrawide');
  const zoom = bestLens(f, 'tele', 'periscope');
  const helper = bestLens(f, 'depth', 'macro', 'mono');
  const spare = fillers(f).length;
  const level = main ? Math.min(1, main.quality / usual.best.wide) : 0;
  const wideLevel = wide ? against(wide.quality, usual.best.ultrawide, 0.3) : 0;
  const zoomLevel = zoom
    ? against(zoom.quality, usual.best.zoom, 0.3) * along(zoom.zoom, [2, 0.75], [3, 0.92], [5, 1])
    : 0;
  const face = against(selfie.quality, usual.best.selfie, 0.25);
  return tally([
    main
      ? [
          along(year, [2007, 86], [2015, 80], [2018, 62], [2022, 54], [2026, 52]) *
            against(level, 1, 0.3),
          say(
            level,
            [0.93, `The ${main.name} camera is as good as any phone camera of ${year}.`],
            [0.58, `The ${main.name} camera takes fine pictures by day and good ones at night.`],
            [0.33, `The ${main.name} camera is good outdoors and grainy at night.`],
            [0.12, `The ${main.name} camera needs bright light for a decent picture.`],
            [0, `The ${main.name} camera takes poor pictures for ${year}.`],
          ),
        ]
      : [8, 'There is no everyday camera, only special lenses.'],
    wide
      ? [
          14 * wideLevel,
          say(
            wideLevel,
            [0.8, `The ${lensName(wide)} fits whole rooms in, with sharp corners.`],
            [0.45, `The ${lensName(wide)} fits a whole room in the picture.`],
            [0, `The ${lensName(wide)} fits more in, but looks soft.`],
          ),
        ]
      : [
          along(year, [2017, 0], [2022, -3]),
          'There is no ultrawide lens, so wide scenes do not fit.',
        ],
    zoom
      ? [
          16 * zoomLevel,
          say(
            zoomLevel,
            [0.75, `The ${lensName(zoom)} brings distant things close and keeps them sharp.`],
            [0.45, `The ${lensName(zoom)} is useful for portraits and stages.`],
            [0, `The ${lensName(zoom)} zooms, but the pictures are poor.`],
          ),
        ]
      : [along(year, [2017, 0], [2022, -4]), 'Nothing brings distant things closer.'],
    helper && helper.quality >= 10
      ? [along(helper.quality, [10, 1], [45, 4]), `The ${lensName(helper)} ${HELPER[helper.type]}.`]
      : spare > 0 && [-spare, `The ${lensName(fillers(f)[0]!)} is only there to raise the count.`],
    selfie.megapixels
      ? [
          10 * face * (d.display.cutout === 'under' ? 0.6 : 1),
          d.display.cutout === 'under'
            ? 'The front camera looks through the screen, so faces are soft.'
            : say(
                face,
                [0.8, `The ${selfie.name} front camera is sharp and flattering.`],
                [0.5, `The ${selfie.name} front camera is good enough for calls and quick posts.`],
                [0, `Faces look blocky on the ${selfie.name} front camera.`],
              ),
        ]
      : [
          along(year, [2009, 0], [2013, -5]),
          year < 2010
            ? `No front camera, like most phones of ${year}.`
            : 'With no front camera, there are no video calls.',
        ],
    {
      none: [along(year, [2008, 0], [2011, -3]), 'With no flash, dark rooms stay dark.'],
      single: [1, 'The flash lights a face across a table.'],
      dual: [2, 'The two-tone flash keeps skin looking natural.'],
      ring: [3, 'The ring light is soft and even up close.'],
    }[d.camera.flash] as Points,
    (d.details.sideKey === 'camera' || d.details.sideKey === 'both') && [
      2,
      'The camera key makes it quick to catch a moment.',
    ],
  ]);
}

const minutesToFill = (f: Facts, power: number) => (2.2 * 60 * f.battery * VOLTS) / 1000 / power;
function duration(minutes: number): string {
  return minutes < 100
    ? `${Math.max(5, Math.round(minutes / 5) * 5)} minutes`
    : `${round(Math.round(minutes / 30) / 2, 1)} hours`;
}

/** The main reason a screen uses more power than usual. */
function screenAppetite(f: Facts): string {
  const { refresh, brightness } = f.d.display;
  const causes: Points[] = [
    [1.04, 'The screen uses a little more power than most.'],
    [f.screen.area / (f.usual.diagonal ** 2 * 2.5), 'The large screen takes more power than most.'],
    [f.panel.power, `The ${inline(f.panel.name)} is a hungry kind of screen.`],
    [
      f.resolution.power,
      `The ${f.resolution.across} lines of the screen take extra power to light.`,
    ],
    [
      1 + (refresh - f.usual.refresh) * 0.0045,
      `Running the screen at ${refresh}${NBSP}Hz costs battery life.`,
    ],
    [
      0.8 + (0.2 * brightness) / f.usual.brightness,
      `A screen this bright, at ${thousands(brightness)} nits, costs battery life.`,
    ],
  ];
  return causes.reduce((top, c) => (c[0] > top[0] ? c : top))[1];
}

function battery(f: Facts): Score {
  const { usual, drains, hours, chip, modem, year, d, battery: size } = f;
  const { charge, wireless } = d.inside;
  const grade = (h: number) =>
    along(h / usual.hours, [0, 0], [0.4, 8], [0.7, 30], [1, 50], [1.3, 64], [1.7, 74], [2.5, 80]);
  // Start from the battery in an ordinary phone, then swap in the real parts one by one.
  const rest = energy(size) / hours - drains.screen - drains.chip - drains.radio;
  const lasting = (screen: number, chipDrain: number, radio: number) =>
    grade(energy(size) / (screen + chipDrain + radio + rest));
  const ordinary = lasting(usual.screenDrain, usual.chipDrain, usual.radioDrain);
  const withScreen = lasting(drains.screen, usual.chipDrain, usual.radioDrain);
  const withChip = lasting(drains.screen, drains.chip, usual.radioDrain);
  const real = grade(hours);
  const amountOfUse = `about ${hoursOf(hours)} of mixed use`;
  const wired = d.details.port !== 'none' && charge > 0;
  const minutes = minutesToFill(f, Math.max(charge, 1));
  const works = wireless > 0 && f.back.radio >= CHARGES_THROUGH;
  return tally([
    [
      ordinary,
      say(
        size / usual.battery,
        [1.25, `${mAh(size)} is a very large battery for ${year}: ${amountOfUse}.`],
        [0.82, `The ${mAh(size)} battery gives ${amountOfUse}.`],
        [0, `${mAh(size)} is a small battery for ${year}: ${amountOfUse}.`],
      ),
    ],
    [
      Math.round(withScreen) - Math.round(ordinary),
      drains.screen < usual.screenDrain
        ? 'The screen uses less power than most, so it lasts longer.'
        : screenAppetite(f),
    ],
    [
      Math.round(withChip) - Math.round(withScreen),
      drains.chip < usual.chipDrain
        ? `The ${chip.name} uses little power.`
        : `The ${chip.name} is hungry, even in everyday use.`,
    ],
    [
      Math.round(real) - Math.round(withChip),
      drains.radio < usual.radioDrain
        ? `The ${inline(modem.name)} radio is easy on the battery.`
        : `The ${inline(modem.name)} radio drains the battery on the move.`,
    ],
    wired
      ? [
          along(charge / usual.charge, [0, 0], [0.25, 2], [0.5, 5], [1, 9], [2, 13], [4, 15]),
          say(
            charge / usual.charge,
            [1.6, `It is full again in about ${duration(minutes)}, at ${watts(charge)}.`],
            [0.6, `Filling it takes about ${duration(minutes)} at ${watts(charge)}.`],
            [0, `At ${watts(charge)} it needs about ${duration(minutes)} to fill.`],
          ),
        ]
      : [0, 'It cannot be charged with a cable.'],
    works
      ? [
          along(wireless, [5, 3], [15, 4], [50, 6]),
          `It also charges without a cable, at ${watts(wireless)}.`,
        ]
      : [along(year, [2019, 0], [2024, -2]), 'There is no charging without a cable.'],
    charge >= 120 && [-3, `Charging at ${watts(charge)} wears the battery out sooner.`],
  ]);
}

/** Drop resistance, 0 to 1, and the part that would go first. */
function dropsOf(f: Facts): { level: number; weakest: string } {
  const bent = Math.max(f.d.display.curve, f.d.body.profile === 'waterfall' ? 1 : 0);
  const front = f.glass.toughness - bent * 0.18;
  const parts: [number, string][] = [
    [front, f.glass.id === 'acrylic' ? 'front' : 'front glass'],
    [f.back.toughness, 'back'],
    [f.frame.toughness, 'frame'],
  ];
  return {
    level: front * 0.4 + f.back.toughness * 0.3 + f.frame.toughness * 0.3,
    weakest: parts.reduce((low, p) => (p[0] < low[0] ? p : low))[1],
  };
}

// prettier-ignore
const WATER: Record<PhoneDesign['inside']['water'], Curve> = {
  none: [[2007, 9], [2012, 8], [2016, 3], [2020, -3], [2026, -6]],
  splash: [[2010, 12], [2016, 8], [2020, 4], [2026, 1]],
  ip67: [[2013, 14], [2018, 12], [2026, 9]],
  ip68: [[2016, 15], [2026, 13]],
};

function build(f: Facts): Score {
  const { frame, back, usual, year, d, body, glass } = f;
  const feel = (frame.feel + back.feel) / 2 - usual.feel;
  const drops = dropsOf(f);
  const tough = drops.level - usual.toughness;
  const { water } = d.inside;
  const shiny = ['gloss', 'polished'].includes(d.back.finish);
  const materials =
    frame.name === back.name
      ? `The ${inline(frame.name)} frame and back`
      : `${capital(article(inline(frame.name)))} frame and ${inline(back.name)} back`;
  return tally([
    [
      along(feel, [-0.5, 2], [-0.25, 12], [0, 25], [0.15, 33], [0.4, 38]),
      say(
        feel,
        [0.12, `${materials} feel expensive in the hand.`],
        [-0.08, `${materials} feel right for a phone of ${year}.`],
        [-0.25, `${materials} feel cheaper than most phones of ${year}.`],
        [-1, `${materials} feel cheap for ${year}.`],
      ),
    ],
    [
      along(tough, [-0.4, 2], [-0.15, 10], [0, 17], [0.2, 25], [0.35, 28]),
      say(
        tough,
        [0.15, 'It should shrug off most drops.'],
        [-0.03, 'It should survive an ordinary drop.'],
        [-0.18, `A fall onto a hard floor could crack the ${drops.weakest}.`],
        [-1, `The ${drops.weakest} will probably crack the first time it falls.`],
      ),
    ],
    [
      along(year, ...WATER[water]),
      {
        none:
          year < 2016
            ? `It has no water protection, like most phones of ${year}.`
            : 'It has no protection from water at all.',
        splash: 'Rain and spills are fine, but not a swim.',
        ip67: 'It survives half an hour in shallow water.',
        ip68: 'It is safe at the bottom of a pool.',
      }[water],
    ],
    [
      along(glass.scratch, [0, 0], [0.5, 5], [1, 10]),
      say(
        glass.scratch,
        [0.7, 'Keys and coins hardly mark the front.'],
        [0.35, 'The front picks up fine scratches in time.'],
        [0, 'The front is scratched within days.'],
      ),
    ],
    [
      along(f.strength, [0.15, -14], [BENDS, -4], [0.5, 2], [0.8, 6]),
      say(
        f.strength,
        [0.5, 'It does not flex when you twist it.'],
        [BENDS, `At ${mm(body.thickness)} thick, it flexes a little when you twist it.`],
        [
          0,
          `At ${mm(body.thickness)} thick and ${mm(body.height)} tall, it could bend in a back pocket.`,
        ],
      ),
    ],
    shiny
      ? [-2, 'The shiny back shows every fingerprint.']
      : [2, `The ${choice('finish', d.back.finish).name.toLowerCase()} back hides fingerprints.`],
  ]);
}

/** How each material sits in the hand. */
const GRIP: Record<Look, Points> = {
  leather: [8, 'is warm and easy to grip'],
  fabric: [8, 'is soft and never slips'],
  rubber: [8, 'never slips'],
  wood: [7, 'is warm to hold'],
  carbon: [6, 'has a fine texture to hold on to'],
  plastic: [5, 'is light and warm to hold'],
  metal: [3, 'is cool and a little slippery'],
  ceramic: [2, 'is smooth and slippery'],
  glass: [2, 'is smooth and slippery'],
};
const EDGES: Record<PhoneDesign['body']['profile'], Points> = {
  round: [12, 'The rounded sides sit softly in the hand.'],
  bevel: [10, 'The tapered back settles into the palm.'],
  waterfall: [8, 'The waterfall edges are smooth, but easy to touch by mistake.'],
  flat: [6, 'The flat sides are easy to hold, though they press into the palm.'],
  chamfer: [5, 'The cut edges look neat and feel a little sharp.'],
};
/** A corner radius below this digs in, and a body wider than this needs two hands. In mm. */
const SQUARE = 5;
const TWO_HANDS = 78;

/** A bump that is not centred makes a phone rock when you tap it on a table. */
const rocks = (f: Facts) =>
  f.body.bump >= 1.5 &&
  f.d.camera.place !== 'centre' &&
  f.d.camera.arrangement !== 'bar' &&
  f.d.camera.housing !== 'bar';

function comfort(f: Facts): Score {
  const { body, usual, year, heat, back, d } = f;
  const slim = body.thickness / usual.thickness;
  const heft = f.weight / usual.weight;
  const [edge, edgeText] = EDGES[d.body.profile];
  const [grip, gripText] = GRIP[back.look];
  const slippery = ['gloss', 'polished'].includes(d.back.finish) ? 1 : 0;
  const wide = mm(body.width);
  const square = body.radius < SQUARE;
  return tally([
    [
      along(
        body.width - along(year, [2007, -6], [2013, -2], [2019, 2]),
        [46, 24],
        [58, 31],
        [66, 32],
        [70, 30],
        [75, 22],
        [80, 12],
        [88, 2],
      ) - along(body.height, [150, 0], [165, 4], [185, 10]),
      body.height > 168
        ? `At ${mm(body.height)} tall, the top corner is out of reach.`
        : say(
            -body.width,
            [-62, `At ${wide} wide, a thumb reaches the whole screen.`],
            [-72.5, `At ${wide} wide, it suits most hands.`],
            [-TWO_HANDS, `At ${wide} wide, it is a stretch for small hands.`],
            [-100, `At ${wide} wide, it needs two hands.`],
          ),
    ],
    [
      along(slim, [0.6, 20], [0.8, 19], [1, 15], [1.25, 7], [1.7, 0]),
      say(
        -slim,
        [-0.8, `At ${mm(body.thickness)}, it is one of the thinnest phones of ${year}.`],
        [-1.12, `It is ${mm(body.thickness)} thick and slips into a pocket.`],
        [-1.3, `It is ${mm(body.thickness)} thick, a little more than most.`],
        [-9, `It is ${mm(body.thickness)} thick and bulges in a pocket.`],
      ),
    ],
    [
      along(heft, [0.6, 20], [0.85, 18], [1, 14], [1.2, 6], [1.5, -5]),
      say(
        -heft,
        [-0.9, `It weighs ${round(f.weight)}${NBSP}g, light for ${year}.`],
        [-1.12, `It weighs ${round(f.weight)}${NBSP}g, about what you would expect.`],
        [-1.25, `It weighs ${round(f.weight)}${NBSP}g, and long calls get tiring.`],
        [-9, `At ${round(f.weight)}${NBSP}g, it drags a jacket pocket down.`],
      ),
    ],
    square
      ? [edge - 5, 'The square corners dig into the palm.']
      : d.body.backCurve > 0.35 && d.body.profile !== 'round'
        ? [Math.min(14, edge + d.body.backCurve * 6), 'The curved back fills the palm.']
        : [Math.min(14, edge + d.body.backCurve * 4), edgeText],
    [grip - slippery, `The ${inline(back.name)} back ${gripText}.`],
    rocks(f) && [
      -along(body.bump, [1.5, 1], [3, 3], [5, 6]),
      'The camera bump makes it rock on a table.',
    ],
    heat.skin > 41.5 && [
      -along(heat.skin, [41.5, 1], [44, 3], [47, 8]),
      `The back reaches ${Math.round(heat.skin)}${NBSP}°C in long games.`,
    ],
  ]);
}

const UNLOCK: Record<PhoneDesign['inside']['unlock'], Points> = {
  pin: [0, 'It opens with a code, and nothing quicker.'],
  home: [11, 'The fingerprint reader in the home button is quick and easy to find.'],
  rear: [10, 'The fingerprint reader sits where your finger already rests.'],
  side: [10, 'The power key reads your fingerprint in one press.'],
  underScreen: [13, 'It reads your fingerprint through the screen.'],
  face: [14, 'It opens as soon as you look at it.'],
  faceAndUnder: [17, 'It opens with a face or a fingerprint, whichever is easier.'],
};
const KEYS: Record<PhoneDesign['details']['sideKey'], Points> = {
  none: [0, ''],
  mute: [4, 'The mute switch works without looking.'],
  action: [4, 'The action key opens whatever you choose.'],
  camera: [4, 'It has a proper camera key.'],
  both: [6, 'There is a key for the camera and another for anything you like.'],
};
/** What each thing in the box is worth to a buyer. */
const GIFTS: Record<string, number> = {
  cable: 2,
  cableBraided: 3,
  charger: 3,
  chargerFast: 5,
  chargerDesk: 5,
  guide: 0.5,
  letter: 0.5,
  simPin: 0.5,
  earphones: 3,
  earbuds: 6,
  adapter: 1,
  caseClear: 2,
  caseLeather: 4,
  screenFilm: 1,
  cloth: 0.5,
  stickers: 0.5,
  postcards: 0.5,
  poster: 0.5,
  pin: 0.5,
  strap: 1,
  stand: 1.5,
  toteBag: 1.5,
  memoryCard: 2,
};

/** Share of the signal that gets out, 0 to 1. */
const signalOf = (f: Facts) =>
  1 -
  (1 - f.back.radio) * 0.5 -
  (f.frame.radio < 0.5 ? (f.d.details.antennaLines ? 0.05 : 0.3) : 0);

/** What a phone gains with a charger, cable and gifts, up to 10 points. */
function boxOf(f: Facts): Points {
  const { contents } = f.d.box;
  const worth = Math.min(10, total(contents.map((id) => GIFTS[id] ?? 0)));
  const plug = contents.some((id) => id.startsWith('charger'));
  if (!plug && f.year < 2020 && f.d.inside.charge > 0)
    return [Math.min(worth, 2) - 4, 'There is no charger in the box.'];
  return [
    worth,
    say(
      worth,
      [7, 'The box is generous, with presents worth keeping.'],
      [4, 'Everything you need is in the box.'],
      [1.5, 'The box holds the basics and no more.'],
      [0, 'There is almost nothing in the box but the phone.'],
    ),
  ];
}

function extras(f: Facts): Score {
  const { d, year, modem, usual } = f;
  const { speakers, haptics, unlock, nfc, infrared } = d.inside;
  const { headphone, sideKey, stylus } = d.details;
  const socket = headphone ? along(year, [2015, 4], [2018, 6]) : along(year, [2015, -7], [2019, 0]);
  const loud = {
    mono: along(year, [2007, 14], [2012, 12], [2018, 6], [2026, 2]),
    stereo: along(year, [2012, 20], [2020, 15], [2026, 14]),
    quad: 21,
  }[speakers];
  const voices = { mono: 'One speaker', stereo: 'Stereo speakers', quad: 'Four speakers' }[
    speakers
  ];
  const signal = signalOf(f);
  const [keyPoints, keyText] = KEYS[sideKey];
  const [unlockPoints, unlockText] = UNLOCK[unlock];
  const reach = modem.generation - usual.generation;
  return tally([
    [
      loud + socket,
      headphone
        ? `${voices} and a headphone socket cover music well.`
        : year < 2017
          ? `${voices}, but no headphone socket.`
          : speakers === 'mono'
            ? 'One speaker sounds thin, and a hand covers it.'
            : `${voices} fill a small room.`,
    ],
    {
      none: [0, 'It cannot buzz, so silent mode means missed calls.'],
      basic: [along(year, [2007, 9], [2016, 5], [2026, 2]), 'The buzz is loud and simple.'],
      precise: [10, 'Typing feels crisp, with a precise tap for each key.'],
    }[haptics] as Points,
    unlock === 'pin'
      ? [along(year, [2007, 12], [2013, 9], [2016, 1], [2026, -4]), unlockText]
      : [unlockPoints, unlockText],
    nfc
      ? [
          along(year, [2007, 4], [2014, 8]) + (infrared ? 3 : 0),
          infrared ? 'It pays in shops and works as a remote control.' : 'It can pay in shops.',
        ]
      : [
          along(year, [2014, 0], [2020, -5]) + (infrared ? 3 : 0),
          infrared
            ? 'It works as a remote control, but cannot pay in shops.'
            : 'It cannot pay in shops.',
        ],
    [
      keyPoints + (stylus ? 9 : 0),
      stylus
        ? 'The stylus is there for notes and drawing.'
        : keyText || 'There are no extra keys for shortcuts.',
    ],
    [
      along(reach, [-2, -6], [-1, 2], [0, 11], [0.5, 14], [1, 15]) - (1 - signal) * 16,
      signal < 0.72
        ? `${modem.name} is let down by a body that blocks the signal.`
        : say(
            reach,
            [0.25, `${modem.name} is ahead of most phones of ${year}.`],
            [-0.6, `${modem.name} is what buyers expect in ${year}.`],
            [-1.2, `${modem.name} is a step behind in ${year}.`],
            [-9, `${modem.name} is slow for ${year}.`],
          ),
    ],
    boxOf(f),
  ]);
}

const WEIGHTS: Record<ScoreId, number> = {
  speed: 0.16,
  screen: 0.17,
  camera: 0.17,
  battery: 0.16,
  build: 0.13,
  comfort: 0.11,
  extras: 0.1,
};
/** Best first: from 80, from 60, from 45 and below that. */
const VERDICT: Record<ScoreId, [string, string, string, string]> = {
  speed: ['It is very fast', 'It is quick enough', 'It is a little slow', 'It is slow'],
  screen: [
    'The screen is a pleasure to look at',
    'The screen is good',
    'The screen is ordinary',
    'The screen lets it down',
  ],
  camera: [
    'The camera is a reason to buy it',
    'The camera is good',
    'The camera is ordinary',
    'The camera is a weak spot',
  ],
  battery: [
    'The battery lasts and lasts',
    'The battery is good for a full day',
    'The battery just gets through the day',
    'The battery will not last the day',
  ],
  build: [
    'It is beautifully made',
    'It is well made',
    'It is made to an ordinary standard',
    'It feels cheaply made',
  ],
  comfort: [
    'It is lovely to hold',
    'It is comfortable to hold',
    'It is a little awkward to hold',
    'It is awkward to hold',
  ],
  extras: [
    'It is full of useful extras',
    'It has the extras people use',
    'It is short on extras',
    'It leaves out things people use',
  ],
};
/** The score of a phone nobody complains about. */
const FAIR = 60;

function overallOf(scores: Record<ScoreId, Score>, year: number): Score {
  const ids = Object.keys(WEIGHTS) as ScoreId[];
  const value = Math.round(total(ids.map((id) => scores[id].value * WEIGHTS[id])));
  const notable = ids
    .map((id) => ({ id, effect: Math.round((scores[id].value - FAIR) * WEIGHTS[id]) }))
    .sort((p, q) => Math.abs(q.effect) - Math.abs(p.effect))
    .filter((p, i) => i < 2 || (i < 6 && p.effect !== 0));
  const base = value - total(notable.map((p) => p.effect));
  const reasons = notable.map(({ id, effect }) => {
    const [great, good, plain, poor] = VERDICT[id];
    const { value: points } = scores[id];
    const verdict = say(points, [80, great], [FAIR, good], [45, plain], [0, poor]);
    return { text: `${verdict}: ${points} for ${id}.`, effect };
  });
  reasons.push({ text: `Where a fair phone of ${year} starts.`, effect: base });
  return { value, reasons: reasons.sort((p, q) => q.effect - p.effect) };
}

// ----------------------------------------------------------------- problems

type Change = (d: PhoneDesign) => PhoneDesign;
type Fix = NonNullable<Problem['fix']>;

const set =
  <K extends ProblemGroup>(part: K, values: Partial<PhoneDesign[K]>): Change =>
  (d) => ({ ...d, [part]: { ...d[part], ...values } });
const each =
  (...changes: Change[]): Change =>
  (d) =>
    changes.reduce((done, change) => change(done), d);
const fix = (label: string, ...changes: Change[]): Fix => ({ label, apply: each(...changes) });
const inBox = (d: PhoneDesign, ...ids: string[]) => ids.some((id) => d.box.contents.includes(id));
const pack =
  (add: string[], remove: string[] = []): Change =>
  (d) => {
    const kept = d.box.contents.filter((id) => !remove.includes(id) && !add.includes(id));
    return set('box', { contents: [...kept, ...add] })(d);
  };
/** Swaps a material, keeping the finish when the new one can take it. */
const remake =
  (part: 'frame' | 'back', material: string): Change =>
  (d) => {
    const { finishes } = find[part](material);
    const finish = finishes.includes(d[part].finish) ? d[part].finish : finishes[0]!;
    return set(part, { material, finish })(d);
  };

/** Wireless charging needs a back that lets at least this much through. */
const CHARGES_THROUGH = 0.5;
/** Least lower border for each front button, in mm. */
const BUTTON_BORDER = { none: 0, round: 12, pill: 7, touch: 6.5, trackball: 10.5, keys: 10 };
/** Cutouts wide enough for a face scanner, or the top border it needs instead. */
const FACE_CUTOUTS = ['notch', 'smallNotch', 'pill'];
const FACE_BORDER = 6;
/** Backs that drink up water however well the phone is sealed. */
const THIRSTY = [
  'leather',
  'suede',
  'bamboo',
  'walnut',
  'birch',
  'cork',
  'fabric',
  'denim',
  'wool',
];
/** Box contents too tall for the slim box. */
const BULKY = [
  'charger',
  'chargerFast',
  'chargerDesk',
  'earbuds',
  'stand',
  'toteBag',
  'caseLeather',
];

const bends = (f: Facts) => f.panel.flexible;
const isThin = (list: number[], thickness: number) => Math.max(...list) > thickness + 1e-6;
/** Highest step of a ladder that a limit and the year allow. */
const highest = (list: Amount[], most: number, year: number) =>
  Math.max(...list.filter((s) => s.value <= most && s.year <= year).map((s) => s.value));
const lowestFrom = (list: Amount[], least: number, year: number) =>
  list.find((s) => s.value >= least && s.year <= year)?.value;

/** The thinnest borders a factory can make around this screen. */
function borders(f: Facts) {
  const { year } = f;
  return {
    bezelSide: up(along(year, [2007, 3], [2012, 2.2], [2016, 1.5], [2026, 0.8])),
    bezelTop: up(along(year, [2007, 5], [2014, 3.5], [2018, 2], [2026, 0.9])),
    bezelBottom: up(
      bends(f)
        ? along(year, [2014, 4], [2019, 2.2], [2026, 0.9])
        : along(year, [2007, 6], [2014, 5], [2018, 4], [2026, 2.4]),
    ),
  };
}

/** Millimetres across half a ring of size 1, as in layout.ts. */
const LENS_RADIUS = 6.7;
/** The layout shrinks rings that are too large for the back. Real lenses only shrink this far. */
const LEAST_RING = 0.72;
/** Size of the rings as drawn, as a share of the size asked for. */
function ringShare(f: Facts): number {
  const main = f.camera().lenses[0];
  return main ? main.r / (LENS_RADIUS * f.lenses[0]!.ring * f.d.camera.scale) : 0;
}
const cameraFits = (f: Facts) => ringShare(f) >= LEAST_RING;

/** Every option the design uses, with the year it arrived. */
function partsOf(f: Facts): [group: ProblemGroup, name: string, year: number][] {
  const { d } = f;
  const { inside, display, details, box, brand } = d;
  const of = (group: ProblemGroup, ...options: Option[]) =>
    options.map((o): [ProblemGroup, string, number] => [group, o.name, o.year]);
  const step = (group: ProblemGroup, list: Amount[], value: number, name: string) =>
    [group, name, amount(list, value).year] as [ProblemGroup, string, number];
  return [
    ...of('inside', f.chip, f.cooling, f.modem),
    ...of(
      'inside',
      choice('unlock', inside.unlock),
      choice('speakers', inside.speakers),
      choice('haptics', inside.haptics),
      choice('water', inside.water),
    ),
    step('inside', catalog.ram, inside.ram, `${gigabytes(inside.ram)} of memory`),
    step('inside', catalog.storage, inside.storage, `${gigabytes(inside.storage)} of storage`),
    step('inside', catalog.charge, inside.charge, `${watts(inside.charge)} charging`),
    step(
      'inside',
      catalog.wireless,
      inside.wireless,
      `${watts(inside.wireless)} wireless charging`,
    ),
    ...of('display', f.panel, f.resolution, f.glass, choice('cutout', display.cutout)),
    step('display', catalog.refresh, display.refresh, `${display.refresh}${NBSP}Hz`),
    ...of('front', f.selfie, choice('frontButton', d.front.button)),
    ...of(
      'camera',
      ...f.lenses,
      choice('arrangement', d.camera.arrangement),
      choice('housing', d.camera.housing),
      choice('flash', d.camera.flash),
    ),
    ...of('frame', f.frame, choice('finish', d.frame.finish)),
    ...of('back', f.back, choice('pattern', d.back.pattern), choice('finish', d.back.finish)),
    ...of('body', choice('profile', d.body.profile)),
    ...of(
      'details',
      choice('port', details.port),
      choice('grille', details.grille),
      choice('sideKey', details.sideKey),
    ),
    ...of('brand', choice('logoFinish', brand.finish)),
    ...of(
      'box',
      find.stock(box.stock),
      choice('boxStyle', box.style),
      choice('tray', box.tray),
      ...box.contents.map((id) => find.boxItem(id)),
    ),
  ];
}

type Check = (f: Facts) => Problem | false;
const problem = (
  level: Problem['level'],
  group: ProblemGroup,
  title: string,
  detail: string,
  remedy?: Fix | false,
): Problem => ({ level, group, title, detail, ...(remedy ? { fix: remedy } : {}) });

const thicker = (thickness: number) =>
  fix(`Make it ${mm(thickness)} thick`, set('body', { thickness }));

/** Things that make a phone impossible to build. */
const stops: Check[] = [
  (f) => {
    const late = partsOf(f).filter(([, , year]) => year > f.year);
    if (!late.length) return false;
    const [group, name, year] = late.reduce((last, p) => (p[2] > last[2] ? p : last));
    const others = late.length - 1;
    const more = others
      ? ` ${others} other ${others > 1 ? 'parts are' : 'part is'} also too new for ${f.year}.`
      : '';
    return problem(
      'stop',
      group,
      'Not invented yet',
      `“${name}” arrives in ${year}, and this phone is from ${f.year}.${more}`,
      fix(`Move to ${year}`, (d) => ({ ...d, year })),
    );
  },
  (f) => {
    const { layers, space, port, socket, stylus } = f.needs;
    const { thickness } = f.body;
    if (!isThin([layers, space], thickness)) return false;
    const need = up(Math.max(layers, space, port, socket, stylus));
    const largest = f.space.lines.reduce((top, l) => (l.volume > top.volume ? l : top));
    const detail =
      space > layers
        ? `The parts need ${round(f.space.used - f.space.total, 1) || 0.1}${NBSP}cm³ more than there is. The ${largest.label.toLowerCase()} takes ${round(largest.volume, 1)} of the ${round(f.space.total, 1)}${NBSP}cm³ inside.`
        : `The screen, the board and the back stack up to ${mm(up(layers))}, and the phone is ${mm(thickness)} thick.`;
    return problem('stop', 'body', 'The insides do not fit', detail, fitFix(f, need));
  },
  (f) => {
    const { thickness, bump } = f.body;
    if (!isThin([f.needs.camera], thickness)) return false;
    const deepest = f.lenses.reduce((top, l) => (l.depth > top.depth ? l : top));
    const raised = Math.max(bump, Math.min(4.6, up(f.lensReach - thickness)));
    const body = Math.max(thickness, up(f.lensReach - raised));
    return problem(
      'stop',
      'camera',
      'The camera is too deep',
      `The ${lensName(deepest)} needs ${mm(f.needs.camera - thickness)} more than the body and its bump give it.`,
      fix(
        body > thickness
          ? `Raise the bump and make it ${mm(body)} thick`
          : `Raise the bump to ${mm(raised)}`,
        set('camera', { bump: raised }),
        set('body', { thickness: body }),
      ),
    );
  },
  (f) => {
    const { needs, body, d } = f;
    return (
      isThin([needs.port], body.thickness) &&
      problem(
        'stop',
        'details',
        'The charging port is too tall',
        `“${choice('port', d.details.port).name}” needs a body at least ${mm(needs.port)} thick.`,
        thicker(up(needs.port)),
      )
    );
  },
  (f) => {
    const { needs, body } = f;
    return (
      isThin([needs.socket], body.thickness) &&
      problem(
        'stop',
        'details',
        'The headphone socket is too tall',
        `It needs a body at least ${mm(needs.socket)} thick, and this one is ${mm(body.thickness)}.`,
        needs.socket - body.thickness < 0.5
          ? thicker(up(needs.socket))
          : fix('Leave out the socket', set('details', { headphone: false })),
      )
    );
  },
  (f) => {
    const { needs, body } = f;
    const short = f.d.details.stylus && body.height < STYLUS.length;
    if (!short && !isThin([needs.stylus], body.thickness)) return false;
    return problem(
      'stop',
      'details',
      'The stylus does not fit',
      `It needs a body ${mm(STYLUS.length)} tall and ${mm(STYLUS.height)} thick.`,
      short
        ? fix('Leave out the stylus', set('details', { stylus: false }))
        : thicker(up(needs.stylus)),
    );
  },
  (f) => {
    const { port } = f.d.details;
    const { charge, wireless } = f.d.inside;
    if ((port !== 'none' && charge > 0) || wireless > 0) return false;
    const plug =
      f.body.thickness < PORT_HEIGHT.micro ? 'magnetic' : f.year >= 2015 ? 'reversible' : 'micro';
    const power = charge || highest(catalog.charge, f.usual.charge, f.year);
    return problem(
      'stop',
      'details',
      'There is no way to charge it',
      'It has no working port and no wireless charging.',
      fix(
        `Add charging at ${watts(power)}`,
        port === 'none' ? set('details', { port: plug }) : (d) => d,
        set('inside', { charge: power }),
      ),
    );
  },
  (f) => {
    const { charge, wireless } = f.d.inside;
    if (!wireless || f.back.radio >= CHARGES_THROUGH) return false;
    const wired = f.d.details.port !== 'none' && charge > 0;
    return problem(
      'stop',
      'back',
      'The back blocks wireless charging',
      `${f.back.name} does not let the charging field through.`,
      wired
        ? fix('Turn off wireless charging', set('inside', { wireless: 0 }))
        : fix('Use a glass back', remake('back', f.year >= 2010 ? 'glass' : 'polycarbonate')),
    );
  },
  (f) => {
    const { refresh } = f.d.display;
    if (refresh <= f.panel.maxRefresh) return false;
    const most = highest(catalog.refresh, f.panel.maxRefresh, f.year);
    return problem(
      'stop',
      'display',
      'The screen cannot run that fast',
      `The ${inline(f.panel.name)} reaches ${f.panel.maxRefresh}${NBSP}Hz at most, not ${refresh}${NBSP}Hz.`,
      fix(`Run it at ${most}${NBSP}Hz`, set('display', { refresh: most })),
    );
  },
  (f) => {
    const { maxBrightness, name } = f.panel;
    return (
      f.d.display.brightness > maxBrightness &&
      problem(
        'stop',
        'display',
        'The screen cannot get that bright',
        `The ${inline(name)} reaches ${thousands(maxBrightness)} nits at most.`,
        fix(
          `Set it to ${thousands(maxBrightness)} nits`,
          set('display', { brightness: maxBrightness }),
        ),
      )
    );
  },
  (f) => {
    const { ram } = f.d.inside;
    if (ram <= f.chip.maxRam) return false;
    return problem(
      'stop',
      'inside',
      'Too much memory for the chip',
      `The ${f.chip.name} can use ${gigabytes(f.chip.maxRam)} at most, not ${gigabytes(ram)}.`,
      fix(`Use ${gigabytes(f.chip.maxRam)}`, set('inside', { ram: f.chip.maxRam })),
    );
  },
  (f) => {
    const waterfall = f.d.body.profile === 'waterfall';
    // Any glass can be ground to a soft edge. Past that the picture itself has to bend.
    if (bends(f) || (!waterfall && f.d.display.curve <= SOFT_EDGE)) return false;
    return problem(
      'stop',
      'display',
      'This screen cannot bend',
      `The ${inline(f.panel.name)} is rigid, so the picture cannot curve over the sides.`,
      fix(
        'Make the front flat',
        set('display', { curve: Math.min(f.d.display.curve, SOFT_EDGE) }),
        waterfall ? set('body', { profile: 'flat' }) : (d) => d,
      ),
    );
  },
  (f) =>
    f.d.display.cutout === 'under' &&
    !bends(f) &&
    problem(
      'stop',
      'display',
      'The camera cannot hide under this screen',
      `Light only gets through a flexible OLED, and this is a ${inline(f.panel.name)}.`,
      fix('Cut a small hole instead', set('display', { cutout: 'punchCentre' })),
    ),
  (f) => {
    const { unlock } = f.d.inside;
    if ((unlock !== 'underScreen' && unlock !== 'faceAndUnder') || bends(f)) return false;
    return problem(
      'stop',
      'inside',
      'The reader cannot see through this screen',
      `A fingerprint reader under the screen needs a flexible OLED, not a ${inline(f.panel.name)}.`,
      unlock === 'faceAndUnder'
        ? fix('Keep only the face scan', set('inside', { unlock: 'face' }))
        : fix('Put the reader in the power key', set('inside', { unlock: 'side' })),
    );
  },
  (f) => {
    if (f.d.inside.unlock !== 'home' || ['round', 'pill'].includes(f.d.front.button)) return false;
    const other = f.year >= 2015 ? 'side' : f.year >= 2014 ? 'rear' : 'pin';
    return problem(
      'stop',
      'inside',
      'The reader has no home button',
      'This fingerprint reader sits inside a round or pill button on the front.',
      fix(
        {
          side: 'Put the reader in the power key',
          rear: 'Put the reader on the back',
          pin: 'Use a code',
        }[other],
        set('inside', { unlock: other }),
      ),
    );
  },
  (f) => {
    const { unlock } = f.d.inside;
    const { cutout, bezelTop } = f.d.display;
    if (!unlock.startsWith('face') || FACE_CUTOUTS.includes(cutout) || bezelTop >= FACE_BORDER)
      return false;
    const wide = f.year >= 2022 && bends(f) ? 'pill' : 'notch';
    return problem(
      'stop',
      'display',
      'The face scanner has no space',
      `It needs a notch, a pill or a top border of ${mm(FACE_BORDER)}.`,
      fix(`Add a ${wide}`, set('display', { cutout: wide })),
    );
  },
  (f) => {
    const need = selfieBorder(f);
    const { bezelTop, bezelBottom } = f.d.display;
    const below = bezelBottom >= need && f.d.front.button === 'none';
    if (bezelTop >= need || below) return false;
    return problem(
      'stop',
      'display',
      'The front camera has no space',
      `Without a hole or a notch it needs a border of ${mm(need)}.`,
      f.year >= 2019
        ? fix('Cut a small hole for it', set('display', { cutout: 'punchCentre' }))
        : fix(`Make the top border ${mm(need)}`, set('display', { bezelTop: need })),
    );
  },
  (f) => {
    const { button } = f.d.front;
    const need = BUTTON_BORDER[button];
    if (f.d.display.bezelBottom >= need) return false;
    return problem(
      'stop',
      'front',
      'The front button does not fit',
      `“${choice('frontButton', button).name}” needs a lower border of ${mm(need)}.`,
      fix(`Make the lower border ${mm(need)}`, set('display', { bezelBottom: need })),
    );
  },
  (f) => {
    const least = borders(f);
    const { bezelSide, bezelTop, bezelBottom } = f.d.display;
    const next = {
      bezelSide: Math.max(bezelSide, least.bezelSide),
      bezelTop: Math.max(bezelTop, least.bezelTop),
      bezelBottom: Math.max(bezelBottom, least.bezelBottom),
    };
    if (
      next.bezelSide === bezelSide &&
      next.bezelTop === bezelTop &&
      next.bezelBottom === bezelBottom
    )
      return false;
    return problem(
      'stop',
      'display',
      'The borders are too thin',
      `In ${f.year} a factory needs ${mm(least.bezelSide)} at the sides, ${mm(least.bezelTop)} above and ${mm(least.bezelBottom)} below this screen.`,
      fix('Use the thinnest possible', set('display', next)),
    );
  },
  (f) =>
    !cameraFits(f) &&
    problem(
      'stop',
      'camera',
      'The camera is too large for the back',
      `Laid out like this, the lenses would have to shrink to ${percent(ringShare(f))} of their size.`,
      smallerCamera(f),
    ),
  (f) => {
    const [first] = crowdedOut(f.d);
    if (!first) return false;
    return problem(
      'stop',
      'details',
      'There is not enough room along the edge',
      `Round corners and other openings leave no space for the ${EDGE_PARTS[first]![0]}.`,
      clearEdge(f.d, first),
    );
  },
  (f) =>
    f.cooling.id === 'fan' &&
    ['ip67', 'ip68'].includes(f.d.inside.water) &&
    problem(
      'stop',
      'inside',
      'A fan lets water in',
      'The fan needs open vents, so the phone cannot be waterproof.',
      fix('Make it splashproof', set('inside', { water: 'splash' })),
    ),
  (f) =>
    f.year < 2018 &&
    !f.d.details.simTray &&
    problem(
      'stop',
      'details',
      'There is nowhere to put a SIM card',
      `No network can connect a phone without one in ${f.year}.`,
      fix('Add a SIM tray', set('details', { simTray: true })),
    ),
];

const SOFT_EDGE = 0.25;

/** Border the front camera needs when there is no cutout for it, in mm. */
const selfieBorder = (f: Facts) =>
  f.selfie.megapixels && f.d.display.cutout === 'none'
    ? up(along(f.year, [2007, 7], [2013, 6], [2019, 4.5], [2026, 3.6]))
    : 0;

/** Openings and keys that must have a place on the edge, and how to do without them. */
const EDGE_PARTS: Partial<Record<EdgeKind, [name: string, leaveOut: Change]>> = {
  port: ['charging port', set('body', { width: 72 })],
  headphone: ['headphone socket', set('details', { headphone: false })],
  stylus: ['stylus', set('details', { stylus: false })],
  tray: ['SIM tray', set('body', { height: 140 })],
  mute: ['mute switch', set('details', { sideKey: 'none' })],
  action: ['action key', set('details', { sideKey: 'none' })],
  camera: ['camera key', set('details', { sideKey: 'none' })],
  infrared: ['infrared window', set('inside', { infrared: false })],
  grille: ['speaker', set('inside', { speakers: 'mono' })],
};
/** Parts of the edge that the design asks for and the body has no room for. */
const crowdedOut = (d: PhoneDesign) => edgeLayout(d).missing.filter((kind) => kind in EDGE_PARTS);

/** Squarer corners give more straight edge. If that is not enough, something has to go. */
function clearEdge(d: PhoneDesign, first: EdgeKind): Fix {
  const squarer = set('body', { radius: Math.min(d.body.radius, 8) });
  if (!crowdedOut(squarer(d)).length) return fix('Make the corners squarer', squarer);
  const changes: Change[] = [];
  let next = d;
  for (let kind = first; kind && changes.length < 6; kind = crowdedOut(next)[0]!) {
    changes.push(EDGE_PARTS[kind]![1]);
    next = each(...changes)(d);
  }
  if (crowdedOut(next).length) changes.push(squarer);
  return fix(`Do without the ${EDGE_PARTS[first]![0]}`, ...changes);
}

/** The smallest change that makes the insides fit: a little thicker, or a smaller battery. */
function fitFix(f: Facts, need: number): Fix {
  const { thickness } = f.body;
  const smaller = roundDown(f.batteryRoom - 10);
  if (need - thickness > 1.2 && f.needs.layers <= thickness && smaller >= f.battery * 0.75)
    return fix(`Fit a ${mAh(smaller)} battery`, set('inside', { battery: smaller }));
  if (need <= 16) return thicker(need);
  // Far too much for this body: grow it, then take what is left out of the battery.
  const grow = set('body', {
    width: Math.max(f.body.width, 72),
    height: Math.max(f.body.height, 150),
    thickness: Math.max(f.body.thickness, 12),
  });
  const room = roundDown(measure(grow(f.d)).batteryRoom - 10);
  const size = clamp(Math.min(f.battery, room), limits.battery);
  return fix(
    `Use a larger body and a ${mAh(size)} battery`,
    grow,
    set('inside', { battery: size }),
  );
}
const roundDown = (size: number) =>
  Math.floor(size / limits.battery.step + 1e-6) * limits.battery.step;

function smallerCamera(f: Facts): Fix {
  const { min: least, step } = limits.scale;
  // The layout has already found the size that fits. It tries sizes 3.5% apart, hence the margin.
  const drawn = ringShare(f) * f.d.camera.scale;
  const fitting = round(Math.floor((drawn * 0.96) / LEAST_RING / step) * step, 2);
  const layouts = (['square', 'column', 'triangle'] as const).filter(
    (id) => choice('arrangement', id).year <= f.year,
  );
  const options: Fix[] = [
    ...(fitting >= least ? [fix('Make the rings smaller', set('camera', { scale: fitting }))] : []),
    ...layouts.map((arrangement) =>
      fix(
        {
          square: 'Group the lenses in a square',
          column: 'Stack the lenses',
          triangle: 'Group the lenses closely',
        }[arrangement],
        set('camera', { arrangement, scale: Math.min(f.d.camera.scale, 0.85) }),
      ),
    ),
  ];
  return (
    options.find((option) => cameraFits(measure(option.apply(f.d)))) ??
    fix(
      'Keep only the main lens',
      set('camera', { arrangement: 'single', housing: 'none', place: 'centre', scale: least }),
      keepLenses((i) => i === 0),
    )
  );
}

/** The cheapest cooling that keeps enough of the chip's speed and still fits. */
function betterCooling(f: Facts, goal: number): Cooling | undefined {
  const spread = 0.7 + (0.3 * faceArea(f.body.width, f.body.height, f.body.radius)) / 10800;
  const need = f.load * goal ** 2;
  const sealed = ['ip67', 'ip68'].includes(f.d.inside.water);
  return catalog.coolings
    .filter((c) => c.year <= f.year && !(c.id === 'fan' && sealed))
    .filter((c) => f.carry + (c.watts - f.cooling.watts) * spread >= need)
    .sort((p, q) => p.cost - q.cost)
    .find((c) => measure(set('inside', { cooling: c.id })(f.d)).fits);
}
/** The quickest chip this body can cool. */
function coolerChip(f: Facts, goal: number): Chip | undefined {
  const most = f.carry / goal ** 2 - f.modem.power * 0.3;
  return catalog.chips
    .filter((c) => c.year <= f.year && c.power <= most)
    .reduce<Chip | undefined>((top, c) => (top && top.single >= c.single ? top : c), undefined);
}
/** Below this share of its speed the chip counts as overheating; above the second it is fine. */
const HOT = 0.62;
const COOL = 0.86;

/** Fewest lines that still look crisp on this screen. */
const crispFrom = (f: Facts) =>
  catalog.resolutions.find(
    (r) => r.year <= f.year && r.across / (f.screen.width / 25.4) >= f.usual.ppi * 0.85,
  );

/** The model moves a logo down when the camera is in its place. */
function logoCrowded(f: Facts): boolean {
  const { place, size } = f.d.brand;
  if (place !== 'centre' && place !== 'upper') return false;
  const { x, y, width, height } = f.camera().bounds;
  const half = 8 * size + 3;
  const middle = place === 'upper' ? f.body.height / 4 : 0;
  return Math.abs(x) - width / 2 < half && y - height / 2 < middle + half;
}

/** Things in the box that this phone cannot use. */
function useless(f: Facts): string[] {
  const { port, headphone, simTray } = f.d.details;
  const { charge, wireless } = f.d.inside;
  const wired = port !== 'none' && charge > 0;
  const pad = wireless > 0 && inBox(f.d, 'chargerDesk');
  const misfits: Record<string, boolean> = {
    cable: port === 'none' && !pad,
    cableBraided: port === 'none' && !pad,
    charger: !wired && !pad,
    chargerFast: !wired && !pad,
    chargerDesk: !wireless,
    earphones: !headphone && (f.year < 2016 || port === 'none') && !inBox(f.d, 'adapter'),
    adapter: headphone,
    simPin: !simTray,
    memoryCard: !simTray,
  };
  return f.d.box.contents.filter((id) => misfits[id]);
}

/** The battery a phone needs for ordinary life, and the body that holds it. */
function longerLife(f: Facts): Fix | false {
  const target = Math.min(
    limits.battery.max,
    Math.ceil((f.battery * 0.85 * f.usual.hours) / Math.max(f.hours, 0.1) / 50) * 50,
  );
  if (target <= f.batteryRoom - 10)
    return fix(`Fit a ${mAh(target)} battery`, set('inside', { battery: target }));
  const larger = measure(set('inside', { battery: target })(f.d));
  const thickness = up(Math.max(larger.needs.space, f.body.thickness));
  return (
    thickness <= f.body.thickness + 2.5 &&
    fix(
      `Fit ${mAh(target)} and make it ${mm(thickness)} thick`,
      set('inside', { battery: target }),
      set('body', { thickness }),
    )
  );
}

/** More than this many times the usual weight is heavy. */
const HEAVY = 1.25;

/** A larger battery worth suggesting: it fits, it helps, and it does not make the phone heavy. */
function largerBattery(f: Facts): number {
  if (!f.fits || f.hours >= f.usual.hours * 1.3) return 0;
  const grams = (f.space.lines[0]!.volume / f.battery) * BATTERY_WEIGHT;
  const spare = (f.usual.weight * HEAVY - f.weight) / grams;
  const size = Math.min(limits.battery.max, f.battery + spare, f.batteryRoom - 10);
  return size < f.battery + Math.max(300, f.battery * 0.12) ? 0 : roundDown(size);
}

/** A lighter frame, a lighter back or a battery that is not so large, if one of them is enough. */
function lighter(f: Facts, most: number): Fix | false {
  const frame = f.year >= 2015 ? 'titanium' : 'aluminium';
  const back = f.year >= 2010 ? 'glass' : 'polycarbonate';
  const grams = (f.space.lines[0]!.volume / f.battery) * BATTERY_WEIGHT;
  const battery = Math.max(limits.battery.min, roundDown(f.battery - (f.weight - most) / grams));
  const lasts = (f.hours * battery) / f.battery >= f.usual.hours;
  const swaps: [boolean, Fix][] = [
    [
      f.frame.density > 5,
      fix(`Use ${article(inline(find.frame(frame).name))} frame`, remake('frame', frame)),
    ],
    [
      f.back.density > 3.5,
      fix(`Use ${article(inline(find.back(back).name))} back`, remake('back', back)),
    ],
    [lasts, fix(`Fit a ${mAh(battery)} battery`, set('inside', { battery }))],
  ];
  const works = swaps.find(([helps, { apply }]) => helps && measure(apply(f.d)).weight <= most);
  return !!works && works[1];
}

const runsFlat = (f: Facts) => f.hours < f.usual.hours * 0.72;

/** Things buyers would complain about, and things that could be better. */
const advice: Check[] = [
  (f) => {
    const { held } = f.heat;
    if (held >= HOT) return false;
    const cooling = betterCooling(f, 0.8) ?? betterCooling(f, HOT + 0.01);
    const chip = coolerChip(f, HOT + 0.02);
    return problem(
      'warn',
      'inside',
      'The chip overheats',
      `It makes ${watts(round(f.load, 1))} of heat and the phone can shed ${watts(round(f.carry, 1))}, so it drops to ${percent(held)} of its speed.`,
      cooling
        ? fix(`Use ${coolingName(cooling)}`, set('inside', { cooling: cooling.id }))
        : !!chip &&
            fix(`Use the ${chip.name}`, (d) =>
              set('inside', { chip: chip.id, ram: Math.min(d.inside.ram, chip.maxRam) })(d),
            ),
    );
  },
  (f) => {
    const { held } = f.heat;
    if (held < HOT || held >= COOL) return false;
    const cooling = betterCooling(f, COOL + 0.02);
    if (!cooling) return false;
    const change = set('inside', { cooling: cooling.id });
    return problem(
      'tip',
      'inside',
      'Better cooling would pay off',
      `The ${f.chip.name} keeps ${percent(held)} of its speed once it is warm. With ${coolingName(cooling)} it would keep ${percent(measure(change(f.d)).heat.held)}.`,
      fix(`Use ${coolingName(cooling)}`, change),
    );
  },
  (f) =>
    runsFlat(f) &&
    problem(
      'warn',
      'inside',
      'It runs flat early',
      `It lasts about ${hoursOf(f.hours)}. Most phones of ${f.year} last about ${hoursOf(f.usual.hours)}.`,
      longerLife(f),
    ),
  (f) => {
    const size = largerBattery(f);
    return (
      size > 0 &&
      problem(
        'tip',
        'inside',
        'There is room for a larger battery',
        `The insides leave ${round(f.space.total - f.space.used, 1)}${NBSP}cm³ empty.`,
        fix(`Fit ${mAh(size)}`, set('inside', { battery: size })),
      )
    );
  },
  (f) => {
    const { thickness } = f.body;
    const firm = thickness * Math.sqrt((BENDS * 1.1) / f.strength);
    const least = up(Math.max(...Object.values(f.needs), firm, limits.thickness.min));
    if (largerBattery(f) || runsFlat(f) || thickness - least < 0.5) return false;
    return problem(
      'tip',
      'body',
      'It could be thinner',
      `It is ${mm(thickness)} thick, and the insides only need ${mm(least)}.`,
      thicker(least),
    );
  },
  (f) => {
    const { thickness, height } = f.body;
    if (f.strength >= BENDS) return false;
    const firm = up(thickness * Math.sqrt((BENDS + 0.01) / f.strength));
    return problem(
      'warn',
      'body',
      'It could bend in a pocket',
      `At ${mm(height)} tall and ${mm(thickness)} thick, ${inline(f.frame.name)} is not stiff enough.`,
      firm <= limits.thickness.max && thicker(firm),
    );
  },
  (f) => {
    const most = f.usual.weight * HEAVY;
    return (
      f.weight > most &&
      problem(
        'tip',
        f.frame.density > 5 ? 'frame' : 'body',
        'It is heavy',
        `It weighs ${round(f.weight)}${NBSP}g. Most phones of ${f.year} weigh about ${round(f.usual.weight)}${NBSP}g.`,
        lighter(f, most),
      )
    );
  },
  (f) =>
    f.body.width > TWO_HANDS &&
    problem(
      'tip',
      'body',
      'It needs two hands',
      `At ${mm(f.body.width)} wide, a thumb cannot reach across.`,
      fix(`Make it ${mm(77)} wide`, set('body', { width: 77 })),
    ),
  (f) =>
    f.body.radius < SQUARE &&
    problem(
      'tip',
      'body',
      'The corners dig in',
      `A corner radius of ${mm(f.body.radius)} presses into the palm.`,
      fix('Round the corners', set('body', { radius: 9 })),
    ),
  (f) =>
    f.frame.radio < 0.5 &&
    !f.d.details.antennaLines &&
    problem(
      'warn',
      'details',
      'The frame blocks the signal',
      `${f.frame.name} stops radio waves. Thin breaks in the frame let them out.`,
      fix('Add antenna lines', set('details', { antennaLines: true })),
    ),
  (f) =>
    f.back.radio < CHARGES_THROUGH &&
    problem(
      'tip',
      'back',
      'The back weakens the signal',
      `${f.back.name} blocks radio waves, so calls drop sooner where coverage is poor.`,
    ),
  (f) => {
    const { charge, wireless } = f.d.inside;
    return (
      f.d.details.port === 'none' &&
      charge > 0 &&
      wireless > 0 &&
      problem(
        'tip',
        'inside',
        'The charging electronics do nothing',
        `Without a port, charging at ${watts(charge)} by cable is not possible.`,
        f.year >= 2019 && fix('Take them out', set('inside', { charge: 0 })),
      )
    );
  },
  (f) => {
    const { charge } = f.d.inside;
    return (
      charge >= 150 &&
      f.d.details.port !== 'none' &&
      problem(
        'warn',
        'inside',
        'Charging this fast ages the battery',
        `At ${watts(charge)} it loses a fifth of its capacity within two years.`,
        fix(`Charge at ${watts(120)}`, set('inside', { charge: 120 })),
      )
    );
  },
  (f) => {
    const target = crispFrom(f);
    if (!target || strainOf(f) < 1.5 || f.resolution.across <= target.across) return false;
    return problem(
      'tip',
      'display',
      'Too many pixels for the chip',
      `The ${f.chip.name} cannot fill ${f.resolution.across} lines at ${f.d.display.refresh}${NBSP}Hz in games.`,
      fix(`Use ${inline(target.name)}`, set('display', { resolution: target.id })),
    );
  },
  (f) => {
    if (f.screen.ppi >= f.usual.ppi * 0.56) return false;
    const target = crispFrom(f);
    return problem(
      'warn',
      'display',
      'Small text looks jagged',
      `The picture has ${Math.round(f.screen.ppi)} pixels per inch. Most phones of ${f.year} have about ${Math.round(f.usual.ppi)}.`,
      !!target && fix(`Use ${inline(target.name)}`, set('display', { resolution: target.id })),
    );
  },
  (f) => {
    const { brightness } = f.d.display;
    const { maxBrightness } = f.panel;
    if (brightness >= f.usual.brightness * 0.3) return false;
    return problem(
      'warn',
      'display',
      'It is hard to read outdoors',
      `${thousands(brightness)} nits is dim. Most phones of ${f.year} reach about ${thousands(round(f.usual.brightness, -1))}.`,
      maxBrightness >= f.usual.brightness * 0.3 &&
        maxBrightness > brightness &&
        fix(
          `Set it to ${thousands(Math.min(maxBrightness, round(f.usual.brightness, -1)))} nits`,
          set('display', { brightness: Math.min(maxBrightness, round(f.usual.brightness, -1)) }),
        ),
    );
  },
  (f) => {
    const { bezelBottom, bezelTop } = f.d.display;
    const even = Math.max(bezelTop, borders(f).bezelBottom);
    if (f.year < 2019 || f.d.front.button !== 'none' || bezelBottom <= even + 1) return false;
    if (bezelTop < selfieBorder(f)) return false;
    return problem(
      'tip',
      'display',
      'The lower border stands out',
      `It is ${mm(bezelBottom)}, and the top is ${mm(bezelTop)}.`,
      fix(`Make it ${mm(even)}`, set('display', { bezelBottom: even })),
    );
  },
  (f) =>
    f.d.display.curve > 0.7 &&
    f.d.body.profile !== 'waterfall' &&
    problem(
      'tip',
      'display',
      'The edges are easy to touch by mistake',
      'The picture runs so far down the sides that fingers rest on it.',
      fix('Curve it less', set('display', { curve: 0.4 })),
    ),
  (f) => {
    const { cutout } = f.d.display;
    return (
      cutout !== 'none' &&
      !f.selfie.megapixels &&
      !f.d.inside.unlock.startsWith('face') &&
      problem(
        'tip',
        'display',
        'The cutout is empty',
        'There is no front camera or face scanner to put in it.',
        fix('Remove the cutout', set('display', { cutout: 'none' })),
      )
    );
  },
  (f) => {
    if (f.lenses.some((l) => l.type === 'wide')) return false;
    const lens = everydayLens(f);
    return problem(
      'warn',
      'camera',
      'There is no everyday camera',
      'Every lens here has a special job. People need one for ordinary photos.',
      fix(`Swap in the ${lens.name} camera`, (d) =>
        set('camera', { lenses: [lens.id, ...d.camera.lenses.slice(1)] })(d),
      ),
    );
  },
  (f) => {
    const main = bestLens(f, 'wide');
    if (!main || f.lenses[0]!.type === 'wide') return false;
    return problem(
      'tip',
      'camera',
      'The main camera is not first',
      `The ${lensName(f.lenses[0]!)} sits in the main position.`,
      fix(`Put the ${main.name} first`, (d) => {
        const others = [...d.camera.lenses];
        others.splice(others.indexOf(main.id), 1);
        return set('camera', { lenses: [main.id, ...others] })(d);
      }),
    );
  },
  (f) => {
    const twins = f.lenses.map((l, i) =>
      f.lenses.some((m, j) => j < i && m.type === l.type && Math.abs(m.zoom / l.zoom - 1) < 0.35),
    );
    const first = f.lenses[twins.indexOf(true)];
    return (
      !!first &&
      problem(
        'tip',
        'camera',
        'Two lenses do the same job',
        `The ${lensName(first)} covers what another lens already does.`,
        fix(
          'Keep only one',
          keepLenses((i) => !twins[i]),
        ),
      )
    );
  },
  (f) => {
    const spare = fillers(f).filter((l) => l !== f.lenses[0]);
    return (
      spare.length > 0 &&
      problem(
        'tip',
        'camera',
        'One lens adds almost nothing',
        `The ${lensName(spare[0]!)} is there to raise the count, and reviewers will say so.`,
        fix(
          'Remove it',
          keepLenses((i) => i === 0 || !spare.includes(f.lenses[i]!)),
        ),
      )
    );
  },
  (f) => {
    if (f.d.camera.arrangement !== 'single' || f.lenses.length < 2) return false;
    const next = (['column', 'row'] as const).find(
      (arrangement) =>
        choice('arrangement', arrangement).year <= f.year &&
        cameraFits(measure(set('camera', { arrangement })(f.d))),
    );
    return problem(
      'warn',
      'camera',
      'Only one lens has a place',
      `The camera layout is for a single lens and this phone has ${f.lenses.length}.`,
      next
        ? fix(
            next === 'column' ? 'Stack them' : 'Put them side by side',
            set('camera', { arrangement: next }),
          )
        : fix(
            'Keep only the main lens',
            keepLenses((i) => i === 0),
          ),
    );
  },
  (f) => {
    const least = Math.max(0, up(f.lensReach - f.body.thickness));
    if (f.body.bump < least + 1.5) return false;
    return problem(
      'tip',
      'camera',
      'The bump is taller than it needs to be',
      least > 0
        ? `The lenses need ${mm(least)}, and the bump is ${mm(f.body.bump)}.`
        : `The lenses fit inside the body, and the bump is ${mm(f.body.bump)}.`,
      fix(`Lower it to ${mm(least + 0.3)}`, set('camera', { bump: round(least + 0.3, 1) })),
    );
  },
  (f) =>
    rocks(f) &&
    f.body.bump >= 2.8 &&
    problem(
      'tip',
      'camera',
      'It rocks on a table',
      `The ${mm(f.body.bump)} bump is on one side, so the phone tips when you tap it.`,
      fix('Centre the camera', set('camera', { place: 'centre' })),
    ),
  (f) =>
    f.d.camera.flash === 'none' &&
    f.year >= 2010 &&
    problem(
      'tip',
      'camera',
      'There is no flash',
      'It also means there is no torch, which people use every day.',
      fix('Add a flash', set('camera', { flash: 'single' })),
    ),
  (f) => {
    const { ram } = f.d.inside;
    if (ram >= f.usual.ram * 0.45) return false;
    const step = lowestFrom(catalog.ram, f.usual.ram * 0.7, f.year) ?? ram;
    const next = Math.min(step, highest(catalog.ram, f.chip.maxRam, f.year));
    return problem(
      'warn',
      'inside',
      'It is short of memory',
      `${gigabytes(ram)} is little for ${f.year}, so apps close in the background.`,
      next >= f.usual.ram * 0.45 && fix(`Use ${gigabytes(next)}`, set('inside', { ram: next })),
    );
  },
  (f) => {
    const { storage } = f.d.inside;
    const next = lowestFrom(catalog.storage, f.usual.storage * 0.5, f.year);
    return (
      storage < f.usual.storage * 0.35 &&
      problem(
        'warn',
        'inside',
        'Storage fills up quickly',
        `${gigabytes(storage)} holds a few apps and not many photos.`,
        next !== undefined && fix(`Use ${gigabytes(next)}`, set('inside', { storage: next })),
      )
    );
  },
  (f) => {
    if (f.year < 2012 || f.modem.generation > f.usual.generation - 0.9) return false;
    const next = catalog.modems
      .filter((m) => m.year <= f.year && m.generation >= f.usual.generation - 0.6)
      .reduce((low, m) => (m.cost < low.cost ? m : low));
    return problem(
      'warn',
      'inside',
      'The network is a step behind',
      `Shops in ${f.year} advertise ${Math.floor(f.usual.generation + 0.2)}G, and this phone has ${f.modem.name}.`,
      fix(`Use ${next.name}`, set('inside', { modem: next.id })),
    );
  },
  (f) =>
    f.year >= 2016 &&
    f.d.inside.unlock === 'pin' &&
    problem(
      'tip',
      'inside',
      'It only opens with a code',
      `Most phones of ${f.year} read a fingerprint or a face.`,
      fix('Add a fingerprint reader', set('inside', { unlock: 'side' })),
    ),
  (f) =>
    f.year >= 2017 &&
    !f.d.inside.nfc &&
    problem(
      'tip',
      'inside',
      'It cannot pay in shops',
      'A contactless chip costs less than a dollar.',
      fix('Add it', set('inside', { nfc: true })),
    ),
  (f) =>
    f.year >= 2020 &&
    f.d.inside.speakers === 'mono' &&
    problem(
      'tip',
      'inside',
      'There is only one speaker',
      'Films and games sound thin, and a hand covers it.',
      fix('Add a second speaker', set('inside', { speakers: 'stereo' })),
    ),
  (f) =>
    f.year >= 2018 &&
    f.year < 2024 &&
    !f.d.details.simTray &&
    problem(
      'tip',
      'details',
      'Some networks still need a SIM card',
      `Many shops in ${f.year} cannot connect a phone without a tray.`,
      fix('Add a SIM tray', set('details', { simTray: true })),
    ),
  (f) => {
    const { level, weakest } = dropsOf(f);
    if (
      level - f.usual.toughness >= -0.1 ||
      f.year < 2012 ||
      inBox(f.d, 'caseClear', 'caseLeather')
    )
      return false;
    return problem(
      'tip',
      'box',
      'It will not take a fall well',
      `The ${weakest} is likely to crack. A case in the box costs less than a dollar.`,
      fix('Add a clear case', pack(['caseClear'])),
    );
  },
  (f) =>
    THIRSTY.includes(f.back.id) &&
    ['ip67', 'ip68'].includes(f.d.inside.water) &&
    problem(
      'tip',
      'back',
      'The back does not like water',
      `The seals hold, but ${inline(f.back.name)} stains and dries slowly.`,
    ),
  (f) => {
    const wrong = (['frame', 'back'] as const).filter(
      (part) => !f[part].finishes.includes(f.d[part].finish),
    );
    const part = wrong[0];
    if (!part) return false;
    const { name, finishes } = f[part];
    return problem(
      'warn',
      part,
      'This finish does not suit the material',
      `${name} cannot be made ${choice('finish', f.d[part].finish).name.toLowerCase()}.`,
      fix(
        `Use ${choice('finish', finishes[0]!).name.toLowerCase()}`,
        ...wrong.map((p) => set(p, { finish: f[p].finishes[0]! })),
      ),
    );
  },
  (f) =>
    logoCrowded(f) &&
    problem(
      'tip',
      'brand',
      'The camera crowds the logo',
      'The camera covers its place, so the logo is squeezed in underneath.',
      fix('Move the logo down', set('brand', { place: 'lower' })),
    ),
  (f) =>
    f.d.brand.place === 'none' &&
    !f.d.brand.wordmark &&
    !f.d.brand.smallPrint &&
    problem(
      'tip',
      'brand',
      'Nothing says who made it',
      'People who like it will not know which name to look for.',
      fix('Add a small logo', set('brand', { place: 'lower', size: 0.7 })),
    ),
  (f) => {
    const bag = inBox(f.d, 'toteBag') && f.d.box.room < 0.5;
    const slim = f.d.box.style === 'slim' && inBox(f.d, ...BULKY);
    if (!bag && !slim) return false;
    return problem(
      'warn',
      'box',
      'The box is too small for what is in it',
      slim ? 'A slim box only has space for flat things.' : 'A tote bag needs a roomy box.',
      fix(
        'Use a larger box',
        slim ? set('box', { style: 'lid' }) : (d) => d,
        bag ? set('box', { room: 0.6 }) : (d) => d,
      ),
    );
  },
  (f) => {
    const wrong = useless(f);
    if (!wrong.length) return false;
    const names = wrong.map((id) => find.boxItem(id).name.toLowerCase().replace('sim', 'SIM'));
    return problem(
      'warn',
      'box',
      'Something in the box does not fit this phone',
      `This phone cannot use the ${names.join(' or the ')}.`,
      fix(wrong.length > 1 ? 'Take them out' : 'Take it out', pack([], wrong)),
    );
  },
  (f) =>
    f.d.details.port !== 'none' &&
    f.d.inside.charge > 0 &&
    !inBox(f.d, 'cable', 'cableBraided') &&
    problem(
      'tip',
      'box',
      'There is no cable in the box',
      'Many buyers will need one on the first day.',
      fix('Add a cable', pack(['cable'])),
    ),
  (f) => {
    const { charge } = f.d.inside;
    const add = charge >= 15 && f.year >= 2014 ? 'chargerFast' : 'charger';
    const wanted = f.year < 2020 || charge >= 65;
    if (!wanted || f.d.details.port === 'none' || !charge || f.d.box.style === 'slim') return false;
    if (inBox(f.d, 'chargerFast') || (add === 'charger' && inBox(f.d, 'charger'))) return false;
    return problem(
      'tip',
      'box',
      'The box has no charger to match',
      f.year < 2020
        ? `Everyone expects a charger in ${f.year}.`
        : `Few people own a charger that reaches ${watts(charge)}.`,
      fix(`Add a ${add === 'charger' ? '' : 'fast '}wall charger`, pack([add], ['charger'])),
    );
  },
];

const keepLenses =
  (keep: (index: number) => boolean): Change =>
  (d) =>
    set('camera', { lenses: d.camera.lenses.filter((_, i) => keep(i)) })(d);

/** A sensible main camera for the year that fits this body. */
function everydayLens(f: Facts): Lens {
  const depth =
    f.body.thickness + f.body.bump - (f.lensReach - Math.max(...f.lenses.map((l) => l.depth)));
  return catalog.lenses
    .filter((l) => l.type === 'wide' && l.year <= f.year && l.depth <= depth)
    .filter((l) => l.quality <= f.usual.best.wide * 0.75 && l.ring <= 1)
    .reduce((top, l) => (l.quality > top.quality ? l : top), catalog.lenses[0]!);
}

/** An improvement must not stop anything from fitting. */
function harmless(f: Facts, { apply }: Fix): boolean {
  const after = measure(apply(f.d));
  const missing = (g: Facts, part: keyof Facts['needs']) =>
    Math.max(0, g.needs[part] - g.body.thickness);
  const parts = Object.keys(f.needs) as (keyof Facts['needs'])[];
  if (!parts.every((part) => missing(after, part) <= missing(f, part) + 1e-6)) return false;
  if (after.d.body === f.d.body && after.d.camera === f.d.camera) return true;
  return cameraFits(after) && !crowdedOut(after.d).length;
}

function problemsOf(f: Facts): Problem[] {
  const found = (list: Check[]) => list.map((check) => check(f)).filter((p) => p !== false);
  const all = found(advice);
  const warnings = all
    .filter((p) => p.level === 'warn')
    .map(({ fix: remedy, ...p }) => (remedy && harmless(f, remedy) ? { ...p, fix: remedy } : p));
  const tips = all.filter((p) => p.level === 'tip' && (!p.fix || harmless(f, p.fix)));
  return [...found(stops), ...warnings, ...tips];
}

// ----------------------------------------------------------------- all together

export function figures(d: PhoneDesign): Figures {
  const f = measure(d);
  const scores = {
    speed: speed(f),
    screen: screenScore(f),
    camera: camera(f),
    battery: battery(f),
    build: build(f),
    comfort: comfort(f),
    extras: extras(f),
  };
  return {
    cost: costOf(f),
    weight: Math.round(f.weight),
    thinnest: up(Math.max(...Object.values(f.needs))),
    space: f.space,
    battery: { hours: round(f.hours, 1) },
    heat: { held: round(f.heat.held, 3), skin: round(f.heat.skin, 1) },
    scores,
    overall: overallOf(scores, f.year),
    problems: problemsOf(f),
  };
}

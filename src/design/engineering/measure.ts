import { catalog } from '../catalog';
import type {
  Chip,
  Cooling,
  Glass,
  Lens,
  Material,
  Modem,
  Panel,
  Resolution,
  Selfie,
} from '../catalog/types';
import { type CameraLayout, cameraLayout } from '../layout';
import type { PhoneDesign } from '../types';
import { limits } from './limits';
import { along, clamp, type Curve, once, round, total } from './maths';
import { find } from './parts';
import type { Figures } from './types';
import { energy, REST, type Typical, typical, VOLTS } from './typical';

export type Look = Material['look'];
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
export const BATTERY_WEIGHT = 2.45;
/** The circuit board, in cm3, and the depth it takes up in mm. */
// prettier-ignore
const BOARD: Curve = [[2007, 14], [2010, 12], [2013, 10.8], [2026, 10.2]];
// prettier-ignore
const BOARD_DEPTH: Curve = [[2007, 4.4], [2010, 3.8], [2013, 3], [2020, 2.7], [2026, 2.4]];
/** Share of the inside that can really be filled. */
// prettier-ignore
const PACKING: Curve = [[2007, 0.82], [2013, 0.84], [2026, 0.88]];
/**
 * Share of the heat that really finds its way out. One thick board in the middle keeps it in
 * one spot; stacked boards, shields and gels learned to spread it.
 */
// prettier-ignore
const SPREAD: Curve = [[2007, 0.45], [2012, 0.5], [2014, 0.56], [2016, 0.72], [2018, 0.88], [2020, 1]];
/** How much more light an early screen threw away than one from 2013. */
// prettier-ignore
const BACKLIGHT: Curve = [[2007, 1.55], [2013, 1]];
/** Fronts that are not glass: thicker, and half its weight. */
export const PLASTIC_FRONTS = ['acrylic', 'pressFilm'];
/** Metals this heavy are cut thinner: a steel back is a sheet, not a slab. */
const HEAVY_METAL = 4;
/** Body thickness each opening needs, in mm. */
export const PORT_HEIGHT = {
  barrel: 6,
  mini: 6.6,
  micro: 5,
  reversible: 4.9,
  magnetic: 4,
  none: 0,
};
const SOCKET_HEIGHT = 5.9;
export const STYLUS = { height: 6.8, length: 125 };
/** The most watts each plug can carry. */
export const PORT_WATTS = {
  barrel: 10,
  mini: 5,
  micro: 18,
  reversible: 240,
  magnetic: 45,
  none: 0,
};

// prettier-ignore
const PORT_SPACE = { barrel: 0.6, mini: 0.8, micro: 0.45, reversible: 0.5, magnetic: 0.4, none: 0 };
const SPEAKER_SPACE = { mono: 0.9, loud: 1.7, stereo: 2, quad: 3.6 };
/** A xenon tube brings a capacitor as large as a pill. */
const FLASH_SPACE: Partial<Record<PhoneDesign['camera']['flash'], number>> = {
  ring: 0.2,
  xenon: 0.6,
};
const HAPTIC_SPACE = { none: 0, basic: 0.3, precise: 0.8 };
// prettier-ignore
const BUTTON_SPACE = {
  none: 0, round: 0.8, pill: 0.5, touch: 0.1, trackball: 1.2, keys: 2.2, arrows: 1.4, letters: 3.5,
};
/** A back that comes off has an edge of its own, in mm, and the battery behind it a case, in cm3. */
const OPEN_BACK = { edge: 0.3, casing: 0.5 };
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
  /** Years of support promised, 1 to 7. */
  support: number;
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
  /** What each watt of a cooler is worth in this body: a large back passes on more of it. */
  coolerShare: number;
  heat: Figures['heat'];
  drains: { screen: number; chip: number; radio: number; rest: number };
  /** Hours of use a full battery gives. */
  hours: number;
  /** The same in days: 1 lasts exactly from morning to night. */
  days: number;
}

/** Below this strength a phone may bend in a pocket. */
export const BENDS = 0.34;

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
  const support = clamp(Math.round(d.software.support), { min: 1, max: 7 });
  const area = faceArea(width, height, radius) / 100;
  const around = 2 * (width + height) - 1.5 * radius;

  // Shell
  const older = along(year, [2007, 1.2], [2016, 1]);
  const wall = WALL[frame.look] * older;
  const cover = COVER[back.look] * older + (details.openBack ? OPEN_BACK.edge : 0);
  const plastic = PLASTIC_FRONTS.includes(glass.id);
  const pane = plastic ? 1.1 : along(year, [2007, 1], [2012, 0.8], [2018, 0.65]);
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
    (inside.infrared ? 0.1 : 0) +
    (inside.fmRadio ? 0.1 : 0);
  const spaceLines = [
    { id: 'battery', label: 'Battery', volume: battery * perMah },
    { id: 'board', label: 'Board, chip and radio', volume: board },
    {
      id: 'cameras',
      label: 'Cameras',
      volume: cameraSpace + (FLASH_SPACE[d.camera.flash] ?? 0),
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
    { id: 'card', label: 'Card slot', volume: details.cardSlot ? 0.35 : 0 },
    { id: 'casing', label: 'Battery case', volume: details.openBack ? OPEN_BACK.casing : 0 },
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
    ((area * cover) / 10) * back.density * (back.density > HEAVY_METAL ? 0.7 : 1) +
    ((area * pane) / 10) * (plastic ? 1.2 : 2.5) +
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
  const spread = along(year, ...SPREAD);
  const coolerShare = spread * (0.7 + (0.3 * area) / 108);
  const carry =
    cooling.watts * coolerShare +
    spread * (area / 120 + back.heat * 1.2 + frame.heat * 0.5 + (thickness - 8) * 0.12);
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
      lit *
        0.0041 *
        along(year, ...BACKLIGHT) *
        panel.power *
        resolution.power *
        refreshCost *
        glare +
      0.03,
    // Most of the day a chip only idles, so one that asks for twice the watts drinks less than that.
    chip: usual.chipDrain * Math.sqrt(chip.power / usual.chipPower),
    radio: 0.03 + modem.power * 0.15,
    rest: REST + (back.id === 'glassShifting' ? 0.03 : 0),
  };
  const hours = energy(battery) / (drains.screen + drains.chip + drains.radio + drains.rest);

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
    support,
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
    // A back that comes off holds nothing together.
    strength:
      frame.toughness *
      STIFF[frame.look] *
      (thickness / 7.5) ** 2 *
      (150 / height) *
      (details.openBack ? 0.92 : 1),
    load,
    carry,
    coolerShare,
    heat: { held, skin },
    drains,
    hours,
    days: hours / usual.day,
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

/** Wireless charging needs a back that lets at least this much through. */
export const CHARGES_THROUGH = 0.5;

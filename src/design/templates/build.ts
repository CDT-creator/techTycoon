import { catalog, choices, pick } from '../catalog';
import type { Amount } from '../catalog/types';
import { type Day, firstOut, isOut, type Shelves } from '../days';
import { newPhone } from '../defaults';
import { figures, limits, measure, typical } from '../engineering';
import { lastChange } from '../shelves';
import type { BoxDesign, Hex, PhoneDesign } from '../types';
import { FIRST_YEAR, LAST_YEAR } from '../years';
import { lookOf } from './looks';
import { rowsOf, type Stand } from './rows';
import { type Klass, shares, spare } from './usual';

const INK: Hex = '#17181a';
const WHITE: Hex = '#f4f2ee';

const to = (value: number, { min, max, step }: { min: number; max: number; step: number }) =>
  Number(Math.min(max, Math.max(min, Math.round(value / step) * step)).toFixed(2));

/** The step on the shelves which comes closest. */
const nearest = (list: Amount[], shelves: Shelves, wanted: number, most = Infinity) =>
  list
    .filter((a) => isOut(a, shelves) && a.value <= most)
    .reduce((a, b) => (Math.abs(b.value - wanted) < Math.abs(a.value - wanted) ? b : a)).value;

const inOrder = catalog.resolutions.toSorted((a, b) => a.across - b.across);
const kept = new Map<string, PhoneDesign>();

/**
 * A sound, ordinary phone of a year and class. With a day it is made of what has come by then, and
 * stays as it is until something new comes. Worked out once, so copy it before keeping it.
 */
export function template(year: number, klass: Klass, day?: Day): PhoneDesign {
  const of = Math.min(LAST_YEAR, Math.max(FIRST_YEAR, Math.round(year)));
  const shelves: Shelves = day ? { year: of, day: lastChange(of, day) } : { year: of };
  const key = [klass, of, shelves.day].filter(Boolean).join('-');
  const phone = kept.get(key) ?? fitted(build(shelves, klass, `template-${key}`), spare[klass]);
  kept.set(key, phone);
  return phone;
}

function build(shelves: Shelves, klass: Klass, id: string): PhoneDesign {
  const { year } = shelves;
  const use = rowsOf(klass, shelves);
  const share = (of: keyof typeof shares) => shares[of][klass];
  const base = newPhone();
  const normal = typical(year);
  const look = lookOf(year, klass);

  const shape = use<number>('shape');
  const [bezelSide, bezelTop, bezelBottom] = use<[number, number, number]>('borders');
  const across = (normal.diagonal * share('diagonal') * 25.4) / Math.hypot(1, shape);
  const panel = pick(catalog.panels, use('panel'));
  const lines = (normal.ppi * share('ppi') * across) / 25.4;
  const sizes = inOrder.filter((r) => r.year <= year);
  const sharp = sizes.find((r) => r.across >= lines) ?? sizes.at(-1)!;
  // Until the size that suits the year is out it stays with a smaller one, or it would go back later.
  const resolution = sizes.findLast((r) => r.across <= sharp.across && isOut(r, shelves))!;

  const frame = pick(catalog.frames, use('frame'));
  const back = pick(catalog.backs, use('back'));
  const lenses = (['wide', 'ultra', 'tele'] as const)
    .map((row) => use<string>(row))
    .filter(Boolean);
  const profile = use<PhoneDesign['body']['profile']>('profile');
  const [arrangement, housing, place, bump] = use<Stand>('stand');
  const top = klass === 'top';

  return {
    ...base,
    id,
    ...shelves,
    backdrop: look.room,
    software: { support: use('support') },
    body: {
      width: to(across + bezelSide * 2, limits.width),
      height: to(across * shape + bezelTop + bezelBottom, limits.height),
      thickness: to(normal.thickness * share('thickness'), limits.thickness),
      radius: year < 2017 ? 10 : 12,
      profile,
      backCurve: profile === 'round' ? 0.25 : 0,
    },
    frame: { material: frame.id, finish: frame.finishes[0]!, colour: look.frame },
    back: {
      ...base.back,
      material: back.id,
      finish: back.finishes[0]!,
      colour: look.back,
      colour2: look.frame,
    },
    display: {
      ...base.display,
      bezelSide,
      bezelTop,
      bezelBottom,
      panel: panel.id,
      resolution: resolution.id,
      refresh: nearest(
        catalog.refresh,
        shelves,
        Math.max(60, normal.refresh * share('refresh')),
        panel.maxRefresh,
      ),
      brightness: to(
        Math.min(normal.brightness * share('brightness'), panel.maxBrightness),
        limits.brightness,
      ),
      glass: use('glass'),
      cutout: use('cutout'),
      wallpaper: look.wallpaper,
      wallpaperColour: look.glow,
    },
    front: {
      button: use('button'),
      colour: klass === 'middle' && year < 2017 ? look.back : '#0c0c0e',
      selfie: use('selfie'),
    },
    camera: {
      ...base.camera,
      lenses,
      arrangement,
      housing,
      place,
      bump,
      colour: look.back,
      ring: look.frame,
      flash: use('flash'),
    },
    details: {
      ...base.details,
      port: use('port'),
      headphone: use('headphone'),
      grille: klass === 'entry' || year < 2010 ? 'slots' : 'dots',
      sideKey: use('sideKey'),
      keyColour: look.frame,
      antennaLines: frame.radio < 0.5,
    },
    inside: {
      ...base.inside,
      chip: use('chip'),
      ram: use('ram'),
      storage: use('storage'),
      battery: to(normal.battery * share('battery'), limits.battery),
      cooling: use('cooling'),
      charge: nearest(catalog.charge, shelves, normal.charge * share('charge')),
      wireless: use('wireless'),
      modem: use('modem'),
      unlock: use('unlock'),
      speakers: use('speakers'),
      haptics: use('haptics'),
      water: use('water'),
      nfc: use('nfc'),
    },
    brand: {
      ...base.brand,
      place: use('logo'),
      finish: top ? 'mirror' : 'print',
      colour: top ? look.frame : look.print,
    },
    box: boxFor(shelves, klass, base.box, look.back, look.glow, use('contents')),
  };
}

function boxFor(
  shelves: Shelves,
  klass: Klass,
  base: BoxDesign,
  colour: Hex,
  glow: Hex,
  contents: string[],
): BoxDesign {
  const plain = { ...base, accent: INK, inside: glow, contents, ribbon: false };
  if (klass === 'entry')
    return {
      ...plain,
      style: 'sleeve',
      stock: 'coated',
      colour,
      accent: WHITE,
      tray: 'pulp',
      room: 0.2,
    };
  if (klass === 'middle')
    return { ...plain, style: 'lid', stock: 'coated', colour: WHITE, tray: 'card' };
  return {
    ...plain,
    style: firstOut(choices.boxStyle, ['magnetic', 'lid'], shelves),
    stock: 'softTouch',
    colour: INK,
    accent: glow,
    art: 'logo',
    print: 'foil',
    tray: 'card',
    trayColour: INK,
    ribbon: true,
  };
}

/** Makes room for the parts, then takes the advice an engineer would give. */
function fitted(design: PhoneDesign, slack: number): PhoneDesign {
  let d = design;
  for (let i = 0; i < 4; i++) {
    const least = figures(d).thinnest + slack;
    if (least > d.body.thickness)
      d = { ...d, body: { ...d.body, thickness: to(least, limits.thickness) } };
    const room = Math.floor(measure(d).batteryRoom / 50) * 50;
    if (room < d.inside.battery) d = { ...d, inside: { ...d.inside, battery: room } };
    const problem = figures(d).problems.find((p) => p.level !== 'tip' && p.fix);
    if (!problem) return d;
    d = problem.fix!.apply(d);
  }
  return d;
}

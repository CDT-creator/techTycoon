import { catalog, pick } from '../catalog';
import type { Amount } from '../catalog/types';
import { newPhone } from '../defaults';
import { figures, limits, measure, typical } from '../engineering';
import type { BoxDesign, Hex, PhoneDesign } from '../types';
import { FIRST_YEAR, LAST_YEAR } from '../years';
import { lookOf } from './looks';
import { at, type Klass, shares, type Since, spare, usual } from './usual';

const INK: Hex = '#17181a';
const WHITE: Hex = '#f4f2ee';

const to = (value: number, { min, max, step }: { min: number; max: number; step: number }) =>
  Number(Math.min(max, Math.max(min, Math.round(value / step) * step)).toFixed(2));

/** The step on sale that year which comes closest. */
const nearest = (list: Amount[], year: number, wanted: number, most = Infinity) =>
  list
    .filter((a) => a.year <= year && a.value <= most)
    .reduce((a, b) => (Math.abs(b.value - wanted) < Math.abs(a.value - wanted) ? b : a)).value;

const kept = new Map<string, PhoneDesign>();

/** A sound, ordinary phone of a year and class. Worked out once, so copy it before keeping it. */
export function template(year: number, klass: Klass): PhoneDesign {
  const of = Math.min(LAST_YEAR, Math.max(FIRST_YEAR, Math.round(year)));
  const key = `${klass}-${of}`;
  const phone = kept.get(key) ?? fitted(build(of, klass), spare[klass]);
  kept.set(key, phone);
  return phone;
}

function build(year: number, klass: Klass): PhoneDesign {
  /** What the class uses in this year. The table holds ids the types know under narrower names. */
  const use = <T>(row: Record<Klass, Since<unknown>>): T => at(year, row[klass]) as T;
  const share = (of: keyof typeof shares) => shares[of][klass];
  const base = newPhone();
  const normal = typical(year);
  const look = lookOf(year, klass);

  const shape = use<number>(usual.shape);
  const [bezelSide, bezelTop, bezelBottom] = use<[number, number, number]>(usual.borders);
  const across = (normal.diagonal * share('diagonal') * 25.4) / Math.hypot(1, shape);
  const panel = pick(catalog.panels, use(usual.panel));
  const lines = (normal.ppi * share('ppi') * across) / 25.4;
  const sizes = catalog.resolutions
    .filter((r) => r.year <= year)
    .toSorted((a, b) => a.across - b.across);
  const resolution = sizes.find((r) => r.across >= lines) ?? sizes.at(-1)!;

  const frame = pick(catalog.frames, use(usual.frame));
  const back = pick(catalog.backs, use(usual.back));
  const lenses = [usual.wide, usual.ultra, usual.tele]
    .map((row) => use<string>(row))
    .filter(Boolean);
  const profile = use<PhoneDesign['body']['profile']>(usual.profile);
  const top = klass === 'top';

  return {
    ...base,
    id: `template-${klass}-${year}`,
    year,
    backdrop: look.room,
    software: { support: use(usual.support) },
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
        year,
        Math.max(60, normal.refresh * share('refresh')),
        panel.maxRefresh,
      ),
      brightness: to(
        Math.min(normal.brightness * share('brightness'), panel.maxBrightness),
        limits.brightness,
      ),
      glass: use(usual.glass),
      cutout: use(usual.cutout),
      wallpaper: look.wallpaper,
      wallpaperColour: look.glow,
    },
    front: {
      button: use(usual.button),
      colour: klass === 'middle' && year < 2017 ? WHITE : '#0c0c0e',
      selfie: use(usual.selfie),
    },
    camera: {
      ...base.camera,
      ...layoutFor(year, klass, lenses.length),
      lenses,
      colour: look.back,
      ring: look.frame,
      flash: use(usual.flash),
    },
    details: {
      ...base.details,
      port: use(usual.port),
      headphone: use(usual.headphone),
      grille: klass === 'entry' ? 'slots' : 'dots',
      sideKey: use(usual.sideKey),
      keyColour: look.frame,
      antennaLines: frame.radio < 0.5,
    },
    inside: {
      ...base.inside,
      chip: use(usual.chip),
      ram: use(usual.ram),
      storage: use(usual.storage),
      battery: to(normal.battery * share('battery'), limits.battery),
      cooling: use(usual.cooling),
      charge: nearest(catalog.charge, year, normal.charge * share('charge')),
      wireless: use(usual.wireless),
      modem: use(usual.modem),
      unlock: use(usual.unlock),
      speakers: use(usual.speakers),
      haptics: use(usual.haptics),
      water: use(usual.water),
      nfc: use(usual.nfc),
    },
    brand: {
      ...base.brand,
      finish: top ? 'mirror' : 'print',
      colour: top ? look.frame : look.print,
    },
    box: boxFor(year, klass, base.box, look.back, look.glow, use(usual.contents)),
  };
}

/** How the lenses stand on the back. A deeper lens gets a taller bump, never a needless one. */
function layoutFor(
  year: number,
  klass: Klass,
  count: number,
): Pick<PhoneDesign['camera'], 'arrangement' | 'housing' | 'place' | 'bump'> {
  if (count === 1)
    return {
      arrangement: 'single',
      housing: klass === 'top' ? 'circle' : 'none',
      place: klass === 'entry' && year >= 2014 ? 'left' : 'centre',
      bump: 0.4,
    };
  if (count === 2 || year < 2019)
    return { arrangement: 'column', housing: 'pill', place: 'left', bump: 1.4 };
  return {
    arrangement: 'triangle',
    housing: 'squircle',
    place: 'left',
    bump: year < 2020 ? 1.5 : 1.8,
  };
}

function boxFor(
  year: number,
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
    style: year < 2011 ? 'lid' : 'magnetic',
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

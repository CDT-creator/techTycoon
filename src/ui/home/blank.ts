import { catalog, pick } from '../../design/catalog';
import type { Amount } from '../../design/catalog/types';
import { newPhone } from '../../design/defaults';
import { figures, limits, measure, typical } from '../../design/engineering';
import type { Hex, PhoneDesign } from '../../design/types';

export const FIRST_YEAR = 2007;
export const LAST_YEAR = 2026;
export const YEARS = Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i);

/** The value that applied from each year on, oldest first. */
type Since<T> = readonly (readonly [year: number, value: T])[];
const at = <T>(year: number, steps: Since<T>): T =>
  (steps.findLast(([from]) => from <= year) ?? steps[0]!)[1];

/** The sensible choice of each year: neither the cheapest nor the newest thing on the shelf. */
// prettier-ignore
const usual = {
  chip: [[2007, 'tern20'], [2010, 'tern30'], [2012, 'tern40'], [2014, 'glint1'], [2015, 'tern50'], [2017, 'tern60'], [2019, 'tern70'], [2021, 'tern80'], [2023, 'tern90'], [2025, 'tern100']],
  panel: [[2007, 'lcdBright'], [2010, 'ips'], [2012, 'ipsThin'], [2016, 'oledRigid'], [2020, 'oled']],
  glass: [[2007, 'tempered1'], [2012, 'tempered2'], [2016, 'tempered3'], [2022, 'tempered4']],
  wide: [[2007, 'wide2'], [2008, 'wide3'], [2010, 'wide5bright'], [2011, 'wide8'], [2013, 'wide13'], [2016, 'wide12'], [2019, 'wide48'], [2021, 'wide50']],
  ultra: [[2007, ''], [2019, 'ultra16'], [2020, 'ultra12'], [2022, 'ultra50']],
  selfie: [[2007, 'none'], [2010, 'selfie1'], [2012, 'selfie2'], [2013, 'selfie5'], [2015, 'selfie8'], [2017, 'selfie16'], [2019, 'selfie32'], [2021, 'selfie12']],
  modem: [[2007, '3g'], [2009, '3gFast'], [2013, '4g'], [2015, '4gPlus'], [2020, '5g'], [2024, '5gPlus']],
  cooling: [[2007, 'none'], [2011, 'graphite'], [2016, 'graphiteStack'], [2018, 'vapour'], [2023, 'vapourSteel']],
  frame: [[2007, 'polycarbonate'], [2013, 'aluminium']],
  back: [[2007, 'polycarbonate'], [2013, 'aluminium'], [2017, 'glass'], [2018, 'glassEtched']],
  profile: [[2007, 'round'], [2020, 'flat']],
  /** Width of the borders, then their height at the top and bottom, in mm. */
  borders: [[2007, [4.4, 15, 20]], [2009, [4, 14, 18]], [2012, [3.4, 13.5, 16]], [2015, [2.8, 12.5, 14.5]], [2017, [2.6, 7, 9]], [2018, [2.6, 3.2, 6]], [2020, [2.2, 2.2, 2.8]], [2023, [1.8, 1.8, 2]]],
  /** Height of the screen compared with its width. */
  shape: [[2007, 1.5], [2010, 1.67], [2013, 1.78], [2017, 2], [2019, 2.14]],
  button: [[2007, 'round'], [2017, 'none']],
  cutout: [[2007, 'none'], [2018, 'teardrop'], [2019, 'punchCentre']],
  unlock: [[2007, 'pin'], [2014, 'home'], [2017, 'rear'], [2020, 'underScreen']],
  port: [[2007, 'mini'], [2009, 'micro'], [2016, 'reversible']],
  flash: [[2007, 'none'], [2009, 'single'], [2014, 'dual']],
  water: [[2007, 'none'], [2014, 'splash'], [2017, 'ip67'], [2019, 'ip68']],
  contents: [[2007, ['cable', 'charger', 'guide']], [2015, ['cable', 'chargerFast', 'guide']], [2021, ['cable', 'guide']]],
  /** A photo set for each year, so moving through them feels like moving. */
  backdrop: [
    [2007, '#ffc229'], [2008, '#f0bfa9'], [2009, '#1fb3b0'], [2010, '#7cc4f2'], [2011, '#a9bd8e'],
    [2012, '#f78fb0'], [2013, '#d9bd90'], [2014, '#c3dc3c'], [2015, '#ff7a2f'], [2016, '#f0bfa9'],
    [2017, '#97dcbd'], [2018, '#bba8ee'], [2019, '#e5432d'], [2020, '#0f6a49'], [2021, '#ffc229'],
    [2022, '#2456dc'], [2023, '#f78fb0'], [2024, '#5b3cc4'], [2025, '#1fb3b0'], [2026, '#ff7a2f'],
  ],
} satisfies Record<string, Since<unknown>>;

const WHITE: Hex = '#f4f2ee';
const SILVER: Hex = '#d6d8db';
const BLACK: Hex = '#0c0c0e';

/** The largest amount on sale that year which most people would not call too much. */
const amount = (list: Amount[], year: number, wanted: number, most = Infinity) =>
  list
    .filter((a) => a.year <= year && a.value <= most)
    .reduce((a, b) => (Math.abs(b.value - wanted) < Math.abs(a.value - wanted) ? b : a)).value;

const to = (value: number, { min, max, step }: { min: number; max: number; step: number }) =>
  Number(Math.min(max, Math.max(min, Math.round(value / step) * step)).toFixed(2));

/** The body around a screen of the usual size, with the usual borders. */
function body(year: number) {
  const { diagonal, thickness } = typical(year);
  const shape = at(year, usual.shape);
  const [bezelSide, bezelTop, bezelBottom] = at(year, usual.borders) as [number, number, number];
  const across = (diagonal * 25.4) / Math.hypot(1, shape);
  return {
    across,
    display: { bezelSide, bezelTop, bezelBottom },
    body: {
      width: to(across + bezelSide * 2, limits.width),
      height: to(across * shape + bezelTop + bezelBottom, limits.height),
      thickness: to(thickness, limits.thickness),
    },
  };
}

const kept = new Map<number, PhoneDesign>();

/**
 * An ordinary white phone of a year, made only from parts that were on sale then.
 * It works and can be built, and everything about it is waiting to be changed.
 * Worked out once for each year, so copy it before keeping it as a phone.
 */
export function blankPhone(year: number): PhoneDesign {
  const phone = kept.get(year) ?? build(year);
  kept.set(year, phone);
  return phone;
}

function build(year: number): PhoneDesign {
  const typicalOf = typical(year);
  const size = body(year);
  const base = newPhone();
  const chip = pick(catalog.chips, at(year, usual.chip));
  const panel = pick(catalog.panels, at(year, usual.panel));
  const lines = (typicalOf.ppi * 0.9 * size.across) / 25.4;
  const resolution = catalog.resolutions
    .filter((r) => r.year <= year)
    .toSorted((a, b) => a.across - b.across)
    .find((r) => r.across >= lines)!;
  const flat = at(year, usual.profile) === 'flat';
  const ultra = at(year, usual.ultra);
  const backdrop = at(year, usual.backdrop) as Hex;
  const design: PhoneDesign = {
    ...base,
    year,
    backdrop,
    body: {
      ...size.body,
      radius: flat ? 12 : 10,
      profile: flat ? 'flat' : 'round',
      backCurve: flat ? 0 : 0.25,
    },
    frame: {
      material: at(year, usual.frame),
      finish: 'satin',
      colour: year < 2013 ? WHITE : SILVER,
    },
    back: {
      ...base.back,
      material: at(year, usual.back),
      finish: year === 2017 ? 'gloss' : 'matte',
      colour: WHITE,
      colour2: SILVER,
    },
    display: {
      ...base.display,
      ...size.display,
      panel: panel.id,
      resolution: resolution.id,
      refresh: amount(catalog.refresh, year, typicalOf.refresh, panel.maxRefresh),
      brightness: to(Math.min(typicalOf.brightness, panel.maxBrightness), limits.brightness),
      glass: at(year, usual.glass),
      cutout: at(year, usual.cutout) as PhoneDesign['display']['cutout'],
      wallpaper: 'dunes',
      wallpaperColour: backdrop,
    },
    front: {
      button: at(year, usual.button) as PhoneDesign['front']['button'],
      colour: year < 2017 ? WHITE : BLACK,
      selfie: at(year, usual.selfie),
    },
    camera: {
      ...base.camera,
      lenses: [at(year, usual.wide), ...(ultra ? [ultra] : [])],
      arrangement: ultra ? 'column' : 'single',
      housing: ultra ? 'pill' : 'none',
      place: ultra ? 'left' : 'centre',
      bump: ultra ? 1.6 : 0.4,
      colour: WHITE,
      ring: SILVER,
      flash: at(year, usual.flash) as PhoneDesign['camera']['flash'],
    },
    details: {
      ...base.details,
      port: at(year, usual.port) as PhoneDesign['details']['port'],
      headphone: year < 2019,
      sideKey: 'none',
      keyColour: SILVER,
      antennaLines: year >= 2013,
    },
    inside: {
      ...base.inside,
      chip: chip.id,
      ram: amount(catalog.ram, year, typicalOf.ram, chip.maxRam),
      storage: amount(catalog.storage, year, typicalOf.storage),
      battery: to(typicalOf.battery, limits.battery),
      cooling: at(year, usual.cooling),
      charge: amount(catalog.charge, year, typicalOf.charge),
      wireless: year < 2020 ? 0 : 15,
      modem: at(year, usual.modem),
      unlock: at(year, usual.unlock) as PhoneDesign['inside']['unlock'],
      speakers: year < 2017 ? 'mono' : 'stereo',
      haptics: year < 2017 ? 'basic' : 'precise',
      water: at(year, usual.water) as PhoneDesign['inside']['water'],
      nfc: year >= 2014,
    },
    brand: { ...base.brand, finish: 'print', colour: '#17181a' },
    box: {
      ...base.box,
      colour: WHITE,
      accent: '#17181a',
      inside: backdrop,
      contents: at(year, usual.contents) as string[],
    },
  };
  return made(design);
}

/** Makes room for the parts, then takes the advice an engineer would give. */
function made(design: PhoneDesign): PhoneDesign {
  let d = design;
  for (let i = 0; i < 4; i++) {
    const { thinnest } = figures(d);
    if (thinnest > d.body.thickness)
      d = { ...d, body: { ...d.body, thickness: to(thinnest + 0.049, limits.thickness) } };
    const room = Math.floor(measure(d).batteryRoom / 50) * 50;
    if (room < d.inside.battery) d = { ...d, inside: { ...d.inside, battery: room } };
    const problem = figures(d).problems.find((p) => p.level !== 'tip' && p.fix);
    if (!problem) return d;
    d = problem.fix!.apply(d);
  }
  return d;
}

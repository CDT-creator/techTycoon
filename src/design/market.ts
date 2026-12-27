import { catalog, pick } from './catalog';
import type { Amount } from './catalog/types';
import { figures, limits } from './engineering';
import { rivals } from './presets';
import { mostSupport } from './selwick';
import { klasses, template } from './templates';
import type { Company, PhoneDesign } from './types';

/** Every dial that can be compared with the rest of the market. */
export type DialId =
  | 'width'
  | 'height'
  | 'thickness'
  | 'resolution'
  | 'refresh'
  | 'brightness'
  | 'borders'
  | 'bump'
  | 'ram'
  | 'storage'
  | 'battery'
  | 'charge'
  | 'wireless'
  | 'support';

/** Where the phones on sale in a year stand on one dial, in the dial's own unit. */
export interface Band {
  /** The value a phone of each class usually has. Rising, except where less is better. */
  entry: number;
  middle: number;
  top: number;
  /** The rival furthest ahead. */
  leader: { value: number; phone: PhoneDesign; company: Company } | null;
}

interface DialRule {
  get(d: PhoneDesign): number;
  set(d: PhoneDesign, value: number): PhoneDesign;
}

type Slider = keyof typeof limits;
/** Keeps a value on the steps of its slider. */
const onSlider = (key: Slider, value: number) => {
  const { min, max, step } = limits[key];
  return Number(Math.min(max, Math.max(min, Math.round(value / step) * step)).toFixed(2));
};
/** The member of a ladder that comes closest. */
const nearest = <T>(list: T[], value: number, size: (item: T) => number) =>
  list.reduce((a, b) => (Math.abs(size(b) - value) < Math.abs(size(a) - value) ? b : a));

const body = (key: 'width' | 'height' | 'thickness'): DialRule => ({
  get: (d) => d.body[key],
  set: (d, v) => ({ ...d, body: { ...d.body, [key]: onSlider(key, v) } }),
});
const inside = (key: 'ram' | 'storage' | 'charge' | 'wireless', list: Amount[]): DialRule => ({
  get: (d) => d.inside[key],
  set: (d, v) => ({
    ...d,
    inside: { ...d.inside, [key]: nearest(list, v, (a) => a.value).value },
  }),
});

const dials: Record<DialId, DialRule> = {
  width: body('width'),
  height: body('height'),
  thickness: body('thickness'),
  // In pixels across, because names such as "Full HD" have no size.
  resolution: {
    get: (d) => pick(catalog.resolutions, d.display.resolution).across,
    set: (d, v) => ({
      ...d,
      display: { ...d.display, resolution: nearest(catalog.resolutions, v, (r) => r.across).id },
    }),
  },
  refresh: {
    get: (d) => d.display.refresh,
    set: (d, v) => ({
      ...d,
      display: { ...d.display, refresh: nearest(catalog.refresh, v, (a) => a.value).value },
    }),
  },
  brightness: {
    get: (d) => d.display.brightness,
    set: (d, v) => ({ ...d, display: { ...d.display, brightness: onSlider('brightness', v) } }),
  },
  // Measured at the sides. The top and bottom move by as much, so the shape of the front stays.
  borders: {
    get: (d) => d.display.bezelSide,
    set: (d, v) => {
      const { bezelSide, bezelTop, bezelBottom } = d.display;
      const side = onSlider('bezelSide', v);
      return {
        ...d,
        display: {
          ...d.display,
          bezelSide: side,
          bezelTop: onSlider('bezelTop', bezelTop + side - bezelSide),
          bezelBottom: onSlider('bezelBottom', bezelBottom + side - bezelSide),
        },
      };
    },
  },
  bump: {
    get: (d) => d.camera.bump,
    set: (d, v) => ({ ...d, camera: { ...d.camera, bump: onSlider('bump', v) } }),
  },
  ram: inside('ram', catalog.ram),
  storage: inside('storage', catalog.storage),
  battery: {
    get: (d) => d.inside.battery,
    set: (d, v) => ({ ...d, inside: { ...d.inside, battery: onSlider('battery', v) } }),
  },
  charge: inside('charge', catalog.charge),
  wireless: inside('wireless', catalog.wireless),
  support: {
    get: (d) => d.software.support,
    set: (d, v) => ({
      ...d,
      software: { support: Math.min(mostSupport(d.year), Math.max(1, Math.round(v))) },
    }),
  },
};

/** The dials on which a phone is ahead when the number is smaller. */
export const lessIsBetter = (dial: DialId) => dial === 'thickness' || dial === 'borders';

export const valueOf = (dial: DialId, design: PhoneDesign): number => dials[dial].get(design);

/** The same phone with one dial moved. Nothing else is changed to make it fit. */
export const withValue =
  (dial: DialId, value: number) =>
  (d: PhoneDesign): PhoneDesign =>
    dials[dial].set(d, value);

/** A rival is on sale in its own year and the two after it. */
export const ON_SALE = 2;
const bands = new Map<string, Band>();

/** Where this year's phones stand on a dial. Worked out once for each year. */
export function bandOf(dial: DialId, year: number): Band {
  const key = `${dial} ${year}`;
  const band = bands.get(key) ?? describe(dial, year);
  bands.set(key, band);
  return band;
}

function describe(dial: DialId, year: number): Band {
  const less = lessIsBetter(dial);
  const further = less ? Math.min : Math.max;
  const ahead = (a: number, b: number) => (less ? a < b : a > b);
  // A class never stands behind the one below it, even in a year when a big battery makes the top
  // phone a hair thicker than the middle one.
  const [entry, middle, top] = klasses
    .map((klass) => valueOf(dial, template(year, klass)))
    .map((_, i, all) => further(...all.slice(0, i + 1))) as [number, number, number];
  const leader = rivals
    .filter(({ design }) => design.year <= year && design.year >= year - ON_SALE)
    .map(({ design, company }) => ({ value: valueOf(dial, design), phone: design, company }))
    .toSorted((a, b) => b.phone.year - a.phone.year)
    .reduce<Band['leader']>((best, r) => (best && !ahead(r.value, best.value) ? best : r), null);
  return { entry, middle, top, leader };
}

/** What a change does to the figures that matter, for "catching up costs this much". */
export interface Price {
  cost: number;
  weight: number;
  hours: number;
  /** Millimetres the body would have to grow, 0 if it fits. */
  thicker: number;
}

const rounded = (n: number, places: number) => Math.round(n * 10 ** places) / 10 ** places;

export function priceOf(design: PhoneDesign, changed: PhoneDesign): Price {
  const [before, after] = [figures(design), figures(changed)];
  return {
    cost: rounded(after.cost.total - before.cost.total, 2),
    weight: after.weight - before.weight,
    hours: rounded(after.battery.hours - before.battery.hours, 1),
    thicker: rounded(Math.max(0, after.thinnest - changed.body.thickness), 1),
  };
}

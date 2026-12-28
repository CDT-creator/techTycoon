import { describe, expect, it } from 'vitest';
import { catalog, type ChoiceGroup, choices } from './catalog';
import type { Amount, Option } from './catalog/types';
import { isOut } from './days';
import { figures, limits } from './engineering';
import { rivals, starters } from './presets';
import { rivalsOn } from './shops';
import type { PhoneDesign } from './types';
import { YEARS } from './years';

const all: [string, PhoneDesign][] = [...starters, ...rivals.map((r) => r.design)].map((d) => [
  d.name,
  d,
]);
const HEX = /^#[0-9a-f]{6}$/;
const EMOJI = /\p{Extended_Pictographic}/u;
const unique = (list: unknown[]) => expect(new Set(list).size).toBe(list.length);

/** The parts a design uses, with the list each one comes from. */
const partsOf = (d: PhoneDesign): [string, Option[]][] => [
  [d.frame.material, catalog.frames],
  [d.back.material, catalog.backs],
  [d.display.panel, catalog.panels],
  [d.display.resolution, catalog.resolutions],
  [d.display.glass, catalog.glasses],
  [d.front.selfie, catalog.selfies],
  [d.inside.chip, catalog.chips],
  [d.inside.cooling, catalog.coolings],
  [d.inside.modem, catalog.modems],
  [d.box.stock, catalog.stocks],
  ...d.camera.lenses.map((id): [string, Option[]] => [id, catalog.lenses]),
  ...d.box.contents.map((id): [string, Option[]] => [id, catalog.boxItems]),
];
const choicesOf = (d: PhoneDesign): Partial<Record<ChoiceGroup, string>> => ({
  profile: d.body.profile,
  finish: d.back.finish,
  pattern: d.back.pattern,
  cutout: d.display.cutout,
  frontButton: d.front.button,
  arrangement: d.camera.arrangement,
  housing: d.camera.housing,
  cameraPlace: d.camera.place,
  flash: d.camera.flash,
  port: d.details.port,
  grille: d.details.grille,
  sideKey: d.details.sideKey,
  unlock: d.inside.unlock,
  speakers: d.inside.speakers,
  haptics: d.inside.haptics,
  water: d.inside.water,
  logoPlace: d.brand.place,
  logoFinish: d.brand.finish,
  boxStyle: d.box.style,
  tray: d.box.tray,
  seal: d.box.seal,
});
const slidersOf = (d: PhoneDesign): [keyof typeof limits, number][] => [
  ['width', d.body.width],
  ['height', d.body.height],
  ['thickness', d.body.thickness],
  ['radius', d.body.radius],
  ['backCurve', d.body.backCurve],
  ['patternStrength', d.back.patternStrength],
  ['brightness', d.display.brightness],
  ['bezelSide', d.display.bezelSide],
  ['bezelTop', d.display.bezelTop],
  ['bezelBottom', d.display.bezelBottom],
  ['curve', d.display.curve],
  ['bump', d.camera.bump],
  ['scale', d.camera.scale],
  ['battery', d.inside.battery],
  ['logoSize', d.brand.size],
  ['room', d.box.room],
];

describe.each(all)('%s', (_, d) => {
  it('uses real parts that were out on its day', () => {
    for (const [id, list] of partsOf(d)) {
      const part = list.find((o) => o.id === id);
      expect(part, id).toBeDefined();
      expect(isOut(part!, d), id).toBe(true);
    }
    for (const [group, id] of Object.entries(choicesOf(d))) {
      const choice = choices[group as ChoiceGroup].find((o) => o.id === id);
      expect(choice, `${group} ${id}`).toBeDefined();
      expect(isOut(choice!, d), `${group} ${id}`).toBe(true);
    }
  });

  it('uses amounts that the menus offer', () => {
    const offered = (list: Amount[], value: number) =>
      list.some((o) => o.value === value && isOut(o, d));
    expect(offered(catalog.ram, d.inside.ram), 'ram').toBe(true);
    expect(offered(catalog.storage, d.inside.storage), 'storage').toBe(true);
    expect(offered(catalog.refresh, d.display.refresh), 'refresh').toBe(true);
    expect(offered(catalog.charge, d.inside.charge), 'charge').toBe(true);
    expect(offered(catalog.wireless, d.inside.wireless), 'wireless').toBe(true);
    for (const [key, value] of slidersOf(d)) {
      const { min, max, step } = limits[key];
      expect(value, key).toBeGreaterThanOrEqual(min);
      expect(value, key).toBeLessThanOrEqual(max);
      const steps = (value - min) / step;
      expect(Math.abs(steps - Math.round(steps)), `${key} is between two steps`).toBeLessThan(1e-6);
    }
  });

  it('has finishes that suit the materials, and proper colours', () => {
    const frame = catalog.frames.find((m) => m.id === d.frame.material)!;
    const back = catalog.backs.find((m) => m.id === d.back.material)!;
    expect(frame.finishes).toContain(d.frame.finish);
    expect(back.finishes).toContain(d.back.finish);
    // prettier-ignore
    const colours = [
      d.backdrop, d.frame.colour, d.back.colour, d.back.colour2, d.display.wallpaperColour,
      d.front.colour, d.camera.colour, d.camera.ring, d.details.keyColour, d.brand.colour,
      d.box.colour, d.box.accent, d.box.inside, d.box.trayColour,
    ];
    for (const colour of colours) expect(colour).toMatch(HEX);
  });

  it('can be built and gives buyers nothing serious to complain about', () => {
    const serious = figures(d).problems.filter((p) => p.level !== 'tip');
    expect(serious.map((p) => `${p.title}: ${p.detail}`)).toEqual([]);
  });

  it('has a box that suits the phone', () => {
    // prettier-ignore
    const fromPhone = [
      d.back.colour, d.back.colour2, d.frame.colour, d.brand.colour, d.camera.ring,
      d.details.keyColour, d.front.colour, d.backdrop, d.display.wallpaperColour,
    ];
    const shared = [d.box.colour, d.box.accent, d.box.inside].some((c) => fromPhone.includes(c));
    expect(shared, 'no colour of the box appears on the phone').toBe(true);
    unique(d.box.contents);
  });

  it('is written plainly', () => {
    const words = [d.name, d.tagline, d.box.message, d.box.sideText, d.brand.smallPrint].join(' ');
    expect(words).not.toMatch(EMOJI);
    expect(words).not.toMatch(/[!]/);
    expect(d.name).toMatch(/^[A-Z]/);
    if (d.tagline) expect(d.tagline).toMatch(/\.$/);
  });
});

describe('starters', () => {
  it('cover the whole time line, oldest first', () => {
    expect(starters.length).toBeGreaterThanOrEqual(14);
    const years = starters.map((d) => d.year);
    expect(years).toEqual([...years].sort((a, b) => a - b));
    expect(years[0]).toBe(2007);
    expect(years.at(-1)).toBe(2026);
    expect(new Set(years).size).toBeGreaterThanOrEqual(12);
    for (const d of starters) expect(d.tagline, d.name).not.toBe('');
  });

  it('are clearly different from each other', () => {
    unique(starters.map((d) => `${d.back.material} ${d.back.pattern} ${d.back.colour}`));
    const kinds = (of: (d: PhoneDesign) => string) => new Set(starters.map(of)).size;
    expect(kinds((d) => d.back.material)).toBeGreaterThanOrEqual(10);
    expect(kinds((d) => d.frame.material)).toBeGreaterThanOrEqual(7);
    expect(kinds((d) => d.display.wallpaper)).toBeGreaterThanOrEqual(9);
    expect(kinds((d) => d.box.style)).toBeGreaterThanOrEqual(5);
    expect(kinds((d) => d.backdrop)).toBeGreaterThanOrEqual(12);
  });
});

describe('rivals', () => {
  it('come from about six companies, each with its own logo', () => {
    expect(rivals.length).toBeGreaterThanOrEqual(8);
    const companies = [...new Set(rivals.map((r) => r.company))];
    expect(companies.length).toBeGreaterThanOrEqual(6);
    unique(companies.map((c) => c.name));
    unique(companies.map((c) => c.logo));
    for (const c of companies) {
      expect(
        catalog.logos.map((l) => l.id),
        c.name,
      ).toContain(c.logo);
      expect(c.colour).toMatch(HEX);
    }
  });

  it('come out on a day, in that order', () => {
    const days = rivals.map(({ design: { year, day } }) => `${year}-${day}`);
    for (const day of days) expect(day).toMatch(/^20\d\d-\d\d-\d\d$/);
    expect(days).toEqual(days.toSorted());
  });

  it('leave no year without at least two of them on sale, from two makers', () => {
    for (const year of YEARS) {
      const onSale = rivalsOn({ year });
      expect(new Set(onSale.map((r) => r.company)).size, String(year)).toBeGreaterThanOrEqual(2);
    }
  });

  it('say something about each phone in a sentence or two', () => {
    for (const { about, design } of rivals) {
      expect(about, design.name).toMatch(/^[A-Z].+\.$/);
      expect(about, design.name).not.toMatch(/[!]/);
      expect(about, design.name).not.toMatch(EMOJI);
      expect(about.length, design.name).toBeLessThanOrEqual(160);
    }
  });
});

describe('all presets', () => {
  it('have their own ids and names, and never change between visits', () => {
    unique(all.map(([, d]) => d.id));
    unique(all.map(([name]) => name));
    for (const [, d] of all) {
      expect(d.createdAt).toBe(Date.parse(`${d.year}-${d.day ?? '09-01'}`));
      expect(d.updatedAt).toBe(d.createdAt);
    }
  });

  it('do not share any part of their data', () => {
    unique(all.map(([, d]) => d.body));
    unique(all.map(([, d]) => d.box.contents));
    unique(all.map(([, d]) => d.camera.lenses));
  });
});

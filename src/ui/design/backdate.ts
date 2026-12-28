import { catalog, choices, pick } from '../../design/catalog';
import type { Amount, Material } from '../../design/catalog/types';
import { typical } from '../../design/engineering';
import { partsOf } from '../../design/engineering/problems/rules';
import type { BoxDesign, PhoneDesign } from '../../design/types';
import { factsOf } from './figures';
import { mend } from './mend';
import { remake } from './paint';

/** The parts of a phone that arrive after a year, so nobody could build it then. */
export const tooNewFor = (design: PhoneDesign, year: number): string[] =>
  partsOf(factsOf(design))
    .filter(([, , arrives]) => arrives > year)
    .map(([, name]) => name);

interface Dated {
  id: string;
  year: number;
}

/** The same option if it was out by then, or the newest one that was. */
function known(list: readonly Dated[], id: string, year: number): string {
  if ((list.find((o) => o.id === id)?.year ?? Infinity) <= year) return id;
  const out = list.filter((o) => o.year <= year);
  return out.reduce((a, b) => (b.year >= a.year ? b : a), out[0] ?? list[0]!).id;
}
/** The most there was of something, up to what the phone has now. */
const upTo = (list: readonly Amount[], value: number, year: number) =>
  Math.max(...list.filter((a) => a.year <= year && a.value <= value).map((a) => a.value), 0) ||
  Math.min(...list.filter((a) => a.year <= year).map((a) => a.value));

/** Prefers the same kind of material, so a glass back does not turn into cork. */
function knownMaterial(list: readonly Material[], id: string, year: number): string {
  const now = list.find((m) => m.id === id);
  if (!now || now.year <= year) return id;
  const alike = list.filter((m) => m.look === now.look && m.year <= year);
  return known(alike.length ? alike : list, id, year);
}

/** The type of a choice survives the lookup, because every id comes from its own group. */
const choose = <T extends string>(list: readonly Dated[], id: T, year: number) =>
  known(list, id, year) as T;

function olderScreen({ display }: PhoneDesign, year: number): PhoneDesign['display'] {
  const panel = pick(catalog.panels, known(catalog.panels, display.panel, year));
  const cutout = pick(choices.cutout, display.cutout);
  return {
    ...display,
    panel: panel.id,
    resolution: known(catalog.resolutions, display.resolution, year),
    glass: known(catalog.glasses, display.glass, year),
    refresh: upTo(catalog.refresh, Math.min(display.refresh, panel.maxRefresh), year),
    brightness: Math.min(display.brightness, panel.maxBrightness),
    curve: panel.flexible ? display.curve : 0,
    cutout: cutout.year > year ? 'none' : display.cutout,
  };
}

/** A box with the papers, trays and extras that could be had in a year. */
export function olderBox(box: BoxDesign, year: number): BoxDesign {
  return {
    ...box,
    style: choose(choices.boxStyle, box.style, year),
    stock: known(catalog.stocks, box.stock, year),
    tray: choose(choices.tray, box.tray, year),
    contents: box.contents.filter(
      (id) => (catalog.boxItems.find((i) => i.id === id)?.year ?? 0) <= year,
    ),
  };
}

/** Moves a phone to an earlier year, with what was in use then for whatever came later. */
export function backdate(design: PhoneDesign, year: number): PhoneDesign {
  let d: PhoneDesign = { ...design, year };
  d = remake('frame', knownMaterial(catalog.frames, d.frame.material, year))(d);
  d = remake('back', knownMaterial(catalog.backs, d.back.material, year))(d);
  const { body, back, front, camera, details, inside, brand, box } = d;
  const lenses = camera.lenses.map((id) => {
    const { type } = catalog.lenses.find((l) => l.id === id) ?? catalog.lenses[0]!;
    const alike = catalog.lenses.filter((l) => l.type === type && l.year <= year);
    return alike.length ? known(alike, id, year) : null;
  });
  const share = Math.min(1, typical(year).battery / typical(design.year).battery);
  const swapped: PhoneDesign = {
    ...d,
    body: { ...body, profile: choose(choices.profile, body.profile, year) },
    back: { ...back, pattern: choose(choices.pattern, back.pattern, year) },
    display: olderScreen(d, year),
    front: {
      ...front,
      selfie: known(catalog.selfies, front.selfie, year),
      // Before swipes, a phone without a button had no way home.
      button:
        year < 2009 && front.button === 'none'
          ? 'round'
          : choose(choices.frontButton, front.button, year),
    },
    camera: {
      ...camera,
      lenses: lenses.filter((id) => id !== null).length
        ? [...new Set(lenses.filter((id) => id !== null))]
        : [known(catalog.lenses, 'wide2', year)],
      arrangement: choose(choices.arrangement, camera.arrangement, year),
      housing: choose(choices.housing, camera.housing, year),
      flash: choose(choices.flash, camera.flash, year),
    },
    details: {
      ...details,
      port: choose(choices.port, details.port, year),
      grille: choose(choices.grille, details.grille, year),
      sideKey: choose(choices.sideKey, details.sideKey, year),
    },
    inside: {
      ...inside,
      chip: known(catalog.chips, inside.chip, year),
      modem: known(catalog.modems, inside.modem, year),
      cooling: known(catalog.coolings, inside.cooling, year),
      ram: upTo(catalog.ram, inside.ram, year),
      storage: upTo(catalog.storage, inside.storage, year),
      // Batteries of the time held less in the same space.
      battery: Math.round((inside.battery * share) / 50) * 50,
      charge: upTo(catalog.charge, inside.charge, year),
      wireless: upTo(catalog.wireless, inside.wireless, year),
      unlock: choose(choices.unlock, inside.unlock, year),
      // A pair becomes one of its two, and not the ringer that happens to stand beside it in the list.
      speakers:
        pick(choices.speakers, inside.speakers).year > year && year < 2012
          ? 'mono'
          : choose(choices.speakers, inside.speakers, year),
      haptics: choose(choices.haptics, inside.haptics, year),
      water: choose(choices.water, inside.water, year),
    },
    brand: { ...brand, finish: choose(choices.logoFinish, brand.finish, year) },
    box: olderBox(box, year),
  };
  return mend(swapped) ?? swapped;
}

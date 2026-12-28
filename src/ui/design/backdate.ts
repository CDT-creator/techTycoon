import { catalog, choices, pick } from '../../design/catalog';
import type { Amount, Material } from '../../design/catalog/types';
import { type Arriving, isOut, type Shelves } from '../../design/days';
import { typical } from '../../design/engineering';
import { partsOf } from '../../design/engineering/problems/rules';
import type { BoxDesign, PhoneDesign } from '../../design/types';
import { factsOf } from './figures';
import { mend } from './mend';
import { remake } from './paint';

/** The parts of a phone that arrive after a day, so nobody could build it then. */
export const tooNewFor = (design: PhoneDesign, shelves: Shelves): string[] =>
  partsOf(factsOf(design))
    .filter(({ part }) => !isOut(part, shelves))
    .map(({ name }) => name);

type Dated = Arriving & { id: string };

/** The same option if it was out by then, or the newest one that was. */
function known(list: readonly Dated[], id: string, shelves: Shelves): string {
  if (list.some((o) => o.id === id && isOut(o, shelves))) return id;
  const out = list.filter((o) => isOut(o, shelves));
  return out.reduce((a, b) => (b.year >= a.year ? b : a), out[0] ?? list[0]!).id;
}
/** The most there was of something, up to what the phone has now. */
function upTo(list: readonly Amount[], value: number, shelves: Shelves): number {
  const out = list.filter((a) => isOut(a, shelves)).map((a) => a.value);
  return Math.max(...out.filter((v) => v <= value), 0) || Math.min(...out);
}

/** Prefers the same kind of material, so a glass back does not turn into cork. */
function knownMaterial(list: readonly Material[], id: string, shelves: Shelves): string {
  const now = list.find((m) => m.id === id);
  if (!now || isOut(now, shelves)) return id;
  const alike = list.filter((m) => m.look === now.look && isOut(m, shelves));
  return known(alike.length ? alike : list, id, shelves);
}

/** The type of a choice survives the lookup, because every id comes from its own group. */
const choose = <T extends string>(list: readonly Dated[], id: T, shelves: Shelves) =>
  known(list, id, shelves) as T;

function olderScreen({ display }: PhoneDesign, shelves: Shelves): PhoneDesign['display'] {
  const panel = pick(catalog.panels, known(catalog.panels, display.panel, shelves));
  const cutout = pick(choices.cutout, display.cutout);
  return {
    ...display,
    panel: panel.id,
    resolution: known(catalog.resolutions, display.resolution, shelves),
    glass: known(catalog.glasses, display.glass, shelves),
    refresh: upTo(catalog.refresh, Math.min(display.refresh, panel.maxRefresh), shelves),
    brightness: Math.min(display.brightness, panel.maxBrightness),
    curve: panel.flexible ? display.curve : 0,
    cutout: isOut(cutout, shelves) ? display.cutout : 'none',
  };
}

/** A box with the papers, trays and extras that could be had by a day. */
export function olderBox(box: BoxDesign, shelves: Shelves): BoxDesign {
  return {
    ...box,
    style: choose(choices.boxStyle, box.style, shelves),
    stock: known(catalog.stocks, box.stock, shelves),
    tray: choose(choices.tray, box.tray, shelves),
    contents: box.contents.filter((id) => isOut(pick(catalog.boxItems, id), shelves)),
  };
}

/** Moves a phone to an earlier day, with what was in use then for whatever came later. */
export function backdate(design: PhoneDesign, { year, day }: Shelves): PhoneDesign {
  const shelves: Shelves = { year, day, own: design.own };
  let d: PhoneDesign = { ...design, ...shelves };
  d = remake('frame', knownMaterial(catalog.frames, d.frame.material, shelves))(d);
  d = remake('back', knownMaterial(catalog.backs, d.back.material, shelves))(d);
  const { body, back, front, camera, details, inside, brand, box } = d;
  const lenses = camera.lenses.map((id) => {
    const { type } = catalog.lenses.find((l) => l.id === id) ?? catalog.lenses[0]!;
    const alike = catalog.lenses.filter((l) => l.type === type && isOut(l, shelves));
    return alike.length ? known(alike, id, shelves) : null;
  });
  const share = Math.min(1, typical(year).battery / typical(design.year).battery);
  const swapped: PhoneDesign = {
    ...d,
    body: { ...body, profile: choose(choices.profile, body.profile, shelves) },
    back: { ...back, pattern: choose(choices.pattern, back.pattern, shelves) },
    display: olderScreen(d, shelves),
    front: {
      ...front,
      selfie: known(catalog.selfies, front.selfie, shelves),
      // Before swipes, a phone without a button had no way home.
      button:
        front.button === 'none' && !isOut(pick(choices.frontButton, 'none'), shelves)
          ? 'round'
          : choose(choices.frontButton, front.button, shelves),
    },
    camera: {
      ...camera,
      lenses: lenses.filter((id) => id !== null).length
        ? [...new Set(lenses.filter((id) => id !== null))]
        : [known(catalog.lenses, 'wide2', shelves)],
      arrangement: choose(choices.arrangement, camera.arrangement, shelves),
      housing: choose(choices.housing, camera.housing, shelves),
      flash: choose(choices.flash, camera.flash, shelves),
    },
    details: {
      ...details,
      port: choose(choices.port, details.port, shelves),
      grille: choose(choices.grille, details.grille, shelves),
      sideKey: choose(choices.sideKey, details.sideKey, shelves),
    },
    inside: {
      ...inside,
      chip: known(catalog.chips, inside.chip, shelves),
      modem: known(catalog.modems, inside.modem, shelves),
      cooling: known(catalog.coolings, inside.cooling, shelves),
      ram: upTo(catalog.ram, inside.ram, shelves),
      storage: upTo(catalog.storage, inside.storage, shelves),
      // Batteries of the time held less in the same space.
      battery: Math.round((inside.battery * share) / 50) * 50,
      charge: upTo(catalog.charge, inside.charge, shelves),
      wireless: upTo(catalog.wireless, inside.wireless, shelves),
      unlock: choose(choices.unlock, inside.unlock, shelves),
      // A pair becomes one of its two, and not the ringer that happens to stand beside it in the list.
      speakers:
        inside.speakers !== 'loud' && !isOut(pick(choices.speakers, 'stereo'), shelves)
          ? 'mono'
          : choose(choices.speakers, inside.speakers, shelves),
      haptics: choose(choices.haptics, inside.haptics, shelves),
      water: choose(choices.water, inside.water, shelves),
    },
    brand: { ...brand, finish: choose(choices.logoFinish, brand.finish, shelves) },
    box: olderBox(box, shelves),
  };
  return mend(swapped) ?? swapped;
}

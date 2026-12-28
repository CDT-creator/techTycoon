import { create } from 'zustand';
import { catalog, choices, pick } from '../../../design/catalog';
import type { Lens } from '../../../design/catalog/types';
import { isOut, type Shelves } from '../../../design/days';
import { type Facts, measure } from '../../../design/engineering';
import { choice } from '../../../design/engineering/parts';
import { cameraFits } from '../../../design/engineering/problems/rules';
import type { CameraArrangement, PhoneDesign } from '../../../design/types';
import { FIRST_YEAR } from '../../../design/years';
import type { Seen } from '../../design/pictures/parts';

export type Kind = Lens['type'];
/** The most lenses a phone can have. */
export const MOST = 5;

/** What to call each kind of lens, on its own and as a group. In the order players want them. */
export const KINDS: Record<Kind, { name: string; plural: string }> = {
  wide: { name: 'an everyday camera', plural: 'Everyday' },
  ultrawide: { name: 'an ultrawide', plural: 'Ultrawide' },
  tele: { name: 'a zoom', plural: 'Zoom' },
  periscope: { name: 'a long zoom', plural: 'Long zoom' },
  macro: { name: 'a close-up lens', plural: 'Close-up' },
  mono: { name: 'a black and white lens', plural: 'Black and white' },
  depth: { name: 'a depth sensor', plural: 'Depth' },
};
export const kindsInOrder = Object.keys(KINDS) as Kind[];

/** What is on the bench: the chosen place, and the time of day in the pictures. Kept between pages. */
export const useOptics = create<{ at: number; night: boolean }>()(() => ({ at: 0, night: false }));

/** What to call a lens in one short word, as on the zoom buttons of a camera. */
export const shortName = (l: Lens, i: number) =>
  i === 0
    ? 'Main'
    : (({ macro: 'Macro', mono: 'Mono', depth: 'Depth' } as Partial<Record<Kind, string>>)[
        l.type
      ] ?? `${l.zoom}x`);

/** A copy of a list with one item in another place. */
export function moved<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

/** Millimetres of depth there are for a lens, between the screen and the top of the bump. */
export function lensRoom({
  body,
  lensReach,
  lenses,
}: Pick<Facts, 'body' | 'lensReach' | 'lenses'>) {
  return body.thickness + body.bump - (lensReach - Math.max(...lenses.map((l) => l.depth)));
}
/** How much too deep a lens is, to a tenth of a millimetre. Zero when it fits. */
export const tooDeep = (lens: Pick<Lens, 'depth'>, room: number) =>
  Math.max(0, Math.ceil((lens.depth - room) * 10 - 1e-6) / 10);

/** The kind of lens a phone would gain most from next. */
export function missingKind(lenses: Pick<Lens, 'type'>[]): Kind {
  const has = (...types: Kind[]) => lenses.some((l) => types.includes(l.type));
  if (!has('wide')) return 'wide';
  if (!has('ultrawide')) return 'ultrawide';
  if (!has('tele', 'periscope')) return 'tele';
  return has('macro') ? 'depth' : 'macro';
}

/**
 * A sound lens to put in an empty place: of the kind that is missing, not too deep,
 * and neither the dearest nor the oldest. The player swaps it from there.
 */
export function nextLens(lenses: Lens[], room: number, shelves: Shelves): Lens {
  const kind = missingKind(lenses);
  const out = catalog.lenses.filter((l) => isOut(l, shelves));
  // Before the special ones arrive, a second everyday camera is all there is.
  const some = [kind, ...kindsInOrder]
    .map((k) => out.filter((l) => l.type === k && l.year > shelves.year - 5))
    .find((list) => list.length > 0)!;
  const fitting = some.filter((l) => !tooDeep(l, room));
  const byQuality = (fitting.length ? fitting : some).toSorted((a, b) => a.quality - b.quality);
  return byQuality[Math.floor(byQuality.length / 2)]!;
}

/** The lenses with a sound one more at the end, and how the recap puts it. */
export function oneMore(design: PhoneDesign): { lenses: string[]; note: string } {
  const { lenses } = design.camera;
  const has = lenses.map((id) => pick(catalog.lenses, id));
  const next = nextLens(has, lensRoom(measure(design)), design);
  return {
    lenses: [...lenses, next.id],
    note: `Added ${KINDS[next.type].name} to ${design.name}`,
  };
}

/** Ways to lay out more than one lens, the usual one first. */
const LAYOUTS: CameraArrangement[] = ['column', 'row', 'square', 'triangle', 'bar', 'scattered'];

/** The camera with other lenses. One lens needs no layout, and a second one asks for one. */
export function withLenses(design: PhoneDesign, lenses: string[]): PhoneDesign {
  const lay = (arrangement: CameraArrangement) => ({
    ...design,
    camera: { ...design.camera, lenses, arrangement },
  });
  if (lenses.length < 2) return lay('single');
  if (design.camera.arrangement !== 'single') return lay(design.camera.arrangement);
  const laid = LAYOUTS.filter((id) => isOut(choice('arrangement', id), design)).map(lay);
  return laid.find((d) => cameraFits(measure(d))) ?? laid[0] ?? lay('single');
}

/** Until somebody can lay out two, there is one lens, and nothing to add. */
export const mayHavePair = (design: PhoneDesign) =>
  design.camera.lenses.length > 1 || LAYOUTS.some((id) => isOut(choice('arrangement', id), design));

/** With two lenses a ring, a triangle and a square are all a stack, and nothing reaches across. */
const OF_TWO: CameraArrangement[] = ['row', 'column', 'diagonal'];
/** Lenses that stand in a line. Round any others a pill is as wide as it is long, so a circle. */
const IN_LINE: CameraArrangement[] = ['single', 'row', 'column', 'bar'];

/** The ways to lay out the lenses of a camera that differ to the eye. One in use is always listed. */
export const waysToLay = ({ lenses, arrangement }: PhoneDesign['camera']) =>
  choices.arrangement.filter(
    ({ id }) =>
      id === arrangement ||
      (lenses.length === 2 ? (OF_TWO as string[]).includes(id) : id !== 'single'),
  );
/** What can hold them. A cover slides over one lens, and a pill round any others than a line is a circle. */
export const waysToHold = ({ arrangement, housing, lenses }: PhoneDesign['camera']) =>
  choices.housing.filter(
    ({ id }) =>
      id === housing ||
      (id === 'slider' ? lenses.length < 2 : id !== 'pill' || IN_LINE.includes(arrangement)),
  );

const ZOOMS: Kind[] = ['tele', 'periscope'];
/** The quality of the best lens on sale that does the same job. */
export const bestOfKind = (type: Kind, shelves: Shelves) =>
  Math.max(
    ...catalog.lenses
      .filter((l) => isOut(l, shelves))
      .filter((l) => l.type === type || (ZOOMS.includes(type) && ZOOMS.includes(l.type)))
      .map((l) => l.quality),
  );
export const bestSelfie = (shelves: Shelves) =>
  Math.max(...catalog.selfies.filter((s) => isOut(s, shelves)).map((s) => s.quality));

/**
 * How good the pictures of a camera are next to the best that can be bought, 0 to 1. Quality is light: half of it
 * is half as good at night, and by day there is enough to hide some of the difference.
 */
export function marksOf(quality: number, best: number): { day: number; night: number } {
  const share = Math.min(1, quality / best);
  return { day: Math.sqrt(share), night: share };
}
export const inTenths = (share: number) => (share * 10).toFixed(1);

/** What to hold a picture up against. */
export type Rival = 'usual' | 'best' | 'past';

/**
 * The lens on the other side of a comparison, of the same kind as this one. It looks
 * at the same thing: a shorter lens has to cut out the middle of its picture.
 */
export function rivalLens(lens: Lens, rival: Rival, { year, day }: Shelves): Seen | null {
  const then = { year: rival === 'past' ? year - 5 : year, day };
  if (then.year < FIRST_YEAR) return null;
  const list = catalog.lenses
    .filter((l) => l.type === lens.type && isOut(l, then))
    .toSorted((a, b) => a.quality - b.quality);
  const best = list.at(-1);
  if (!best) return null;
  // An ordinary phone has a lens about half as good as the best one.
  const aim = best.quality * (rival === 'usual' ? 0.55 : 1);
  const other = list.reduce((a, b) =>
    Math.abs(b.quality - aim) < Math.abs(a.quality - aim) ? b : a,
  );
  return asSeenBy(other, lens);
}
/** The same view through another lens. */
export const asSeenBy = (other: Lens, lens: Lens): Seen => ({
  ...other,
  zoom: Math.min(other.zoom, lens.zoom),
  crop: Math.max(1, lens.zoom / other.zoom),
});

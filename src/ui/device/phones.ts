import { catalog } from '../../design/catalog';
import type { ScoreId } from '../../design/engineering';
import { type Arriving, isOut, type Shelves } from '../../design/days';
import { rivals } from '../../design/presets';
import { isOnSale } from '../../design/shops';
import type { Company, Hex, PhoneDesign } from '../../design/types';

export { factsOf, figuresOf } from '../design/figures';

/** A phone that can be looked at or compared: one of the player's own, or a rival's. */
export interface Phone {
  id: string;
  /** What to call it here. Two phones in one comparison never share it. */
  name: string;
  design: PhoneDesign;
  company: Company | null;
  /** What a rival is like, in a sentence or two. */
  about?: string;
  own: boolean;
}

export const MOST = 3;

const rivalPhones: Phone[] = rivals.map(({ company, design, about }) => ({
  id: design.id,
  name: design.name,
  design,
  company,
  about,
  own: false,
}));

/** Everything on offer: the player's phones, and those of the rivals. */
export function allPhones(
  designs: PhoneDesign[],
  company: Company | null,
): { own: Phone[]; rivals: Phone[] } {
  const own = designs.map((d) => ({ id: d.id, name: d.name, design: d, company, own: true }));
  return { own, rivals: rivalPhones };
}

/** When a phone came into the shops. */
const cameOn = ({ design: { year, day } }: Phone): Arriving => ({ year, on: day });

/**
 * Phones as a buyer of one phone would see them, the nearest first: those beside it in the shop,
 * the ones before it, and what has come since then up to today. Nobody has seen any others.
 */
export function shelvesFor(phone: Shelves, phones: Phone[], today: Shelves) {
  const far = (p: Phone) => Math.abs(p.design.year - phone.year);
  const near = phones.toSorted((a, b) => far(a) - far(b) || a.name.localeCompare(b.name));
  const [onSale, others] = [true, false].map((is) =>
    near.filter(({ design }) => isOnSale(design, phone) === is),
  ) as [Phone[], Phone[]];
  return {
    onSale,
    earlier: others.filter((p) => isOut(cameOn(p), phone)),
    since: others.filter((p) => !isOut(cameOn(p), phone) && isOut(cameOn(p), today)),
  };
}

/**
 * The phones for some ids, in order. A design may have been scrapped since the
 * comparison was opened, so unknown ids are left out, and so are repeats.
 */
export function findPhones(
  ids: string[],
  designs: PhoneDesign[],
  company: Company | null,
): Phone[] {
  const { own, rivals: others } = allPhones(designs, company);
  const known = [...new Set(ids)]
    .map((id) => own.find((p) => p.id === id) ?? others.find((p) => p.id === id))
    .filter((p) => p !== undefined)
    .slice(0, MOST);
  return withClearNames(known);
}

/** Phones with the same name get their year, or a number when that is the same too. */
export function withClearNames(phones: Phone[]): Phone[] {
  const plain = phones.map((p) => p.name.trim() || 'Unnamed phone');
  const dated = plain.map((name, i) =>
    plain.filter((n) => n === name).length > 1 ? `${name} (${phones[i]!.design.year})` : name,
  );
  return phones.map((p, i) => {
    const same = dated.flatMap((name, j) => (name === dated[i] ? [j] : []));
    const name = same.length > 1 ? `${plain[i]} (${same.indexOf(i) + 1})` : dated[i]!;
    return name === p.name ? p : { ...p, name };
  });
}

export const scoreNames: Record<ScoreId, string> = {
  speed: 'Speed',
  screen: 'Screen',
  camera: 'Camera',
  battery: 'Battery',
  build: 'Build',
  comfort: 'Comfort',
  extras: 'Extras',
};
export const scoreIds = Object.keys(scoreNames) as ScoreId[];

/** How different two colours look. Weighted for the eye, 0 to about 765. */
function gap(a: Hex, b: Hex): number {
  const parts = (hex: Hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) || 0);
  const [r1, g1, b1] = parts(a) as [number, number, number];
  const [r2, g2, b2] = parts(b) as [number, number, number];
  const red = (r1 + r2) / 2;
  return Math.sqrt(
    (2 + red / 256) * (r1 - r2) ** 2 +
      4 * (g1 - g2) ** 2 +
      (2 + (255 - red) / 256) * (b1 - b2) ** 2,
  );
}

/** "Rust", or "Close to Rust" for a colour the player mixed. */
export function colourName(hex: Hex): string {
  const near = catalog.colours.reduce((a, b) => (gap(hex, b.hex) < gap(hex, a.hex) ? b : a));
  const exact = gap(hex, near.hex) < 6;
  return exact ? near.name : `Close to ${near.name.toLowerCase()}`;
}

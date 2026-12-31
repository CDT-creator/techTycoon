import { newParts } from '../../design/newParts';
import type { BuyerId, PhoneDesign } from '../../design/types';
import type { Business } from '../types';

/** Tenths of a point by which buyers may like a phone more or less than the reviewers do. */
const USUAL = 3;
/** So many parts that nobody has built with before make a phone a daring one. */
const DARING = 4;
/** After so many phones for the same people a maker knows them. */
const FAMILIAR = 3;

/** How little anybody can say beforehand about what buyers will make of a phone, and why. */
export interface Unsure {
  tenths: number;
  daring: boolean;
  /** The maker has sold these people several phones. */
  familiar: boolean;
  /**
   * The first phone of a company, and a plain one. Nobody expects anything of a new name, so it is held
   * against its rivals and nothing else, and at a fair price nobody turns away.
   */
  first: boolean;
}

/** The part of a company that this follows from. In tests a seed is a company without a past. */
export type Past = Pick<Business, 'seed'> & Partial<Pick<Business, 'products'>>;

export function unsureOf({ products = [] }: Past, design: PhoneDesign, group: BuyerId): Unsure {
  const daring = newParts(design).length >= DARING;
  const familiar = products.filter((p) => p.group === group).length >= FAMILIAR;
  const first = !products.length;
  const tenths = USUAL + Number(daring) - Number(familiar);
  return { tenths, daring, familiar, first: first && !daring };
}

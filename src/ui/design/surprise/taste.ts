import type { BuyerId, PhoneDesign } from '../../../design/types';

/**
 * What a group of buyers leans towards. A lean of 0 takes any good part of the
 * year, 1 mostly the best of them and -1 mostly the plainest.
 */
export interface Taste {
  chip: number;
  screen: number;
  camera: number;
  /** Times the usual battery. */
  battery: [least: number, most: number];
  /** Memory and storage, as times the usual. */
  room: [least: number, most: number];
  charge: [least: number, most: number];
  /** How often the back has a pattern, where its material can take one. */
  pattern: number;
  /** How often a strong colour is preferred to a quiet one. */
  lively: number;
  support: PhoneDesign['software']['support'];
}

export const tastes: Record<BuyerId, Taste> = {
  students: {
    chip: -0.8,
    screen: -0.7,
    camera: -0.8,
    battery: [1, 1.2],
    room: [0.6, 1.1],
    charge: [0.8, 1.3],
    pattern: 0.6,
    lively: 0.85,
    support: 2,
  },
  everyday: {
    chip: -0.1,
    screen: 0,
    camera: 0.3,
    battery: [0.95, 1.15],
    room: [0.8, 1.4],
    charge: [0.8, 1.4],
    pattern: 0.35,
    lively: 0.55,
    support: 2,
  },
  creators: {
    chip: 0.4,
    screen: 0.9,
    camera: 1,
    battery: [0.95, 1.1],
    room: [1.2, 2.4],
    charge: [1, 1.6],
    pattern: 0.35,
    lively: 0.5,
    support: 3,
  },
  power: {
    chip: 1,
    screen: 0.6,
    camera: -0.2,
    battery: [1, 1.2],
    room: [1.3, 2.4],
    charge: [1.3, 2.4],
    pattern: 0.4,
    lively: 0.4,
    support: 2,
  },
  business: {
    chip: 0.2,
    screen: 0.1,
    camera: -0.4,
    battery: [1.05, 1.25],
    room: [1, 1.8],
    charge: [1, 1.6],
    pattern: 0.12,
    lively: 0.18,
    support: 4,
  },
};

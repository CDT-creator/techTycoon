/**
 * What the player does with a phone themselves, before anybody can buy it.
 *
 * - **Four tests of one's own** in each round of the lab (`own.ts`). Each looks at one side of the phone
 *   (`sides.ts`) and finds a hidden bug there, if there is one. Two at most are mended in a round.
 * - **The rig** (`rig.ts`), which breaks prototypes by the limits that follow from the design (`limits.ts`).
 * - **Claims on the box** (`claims/`): up to three lines, each with a number the maker sets, proved, guessed
 *   or untrue. They bring buyers. Being found out costs more than they brought, mostly.
 *
 * All of it can be left alone, and then every other rule of the business gives what it gave without it.
 */
export * from './claims';
export { type ClaimResult, claimResult, type Repeat, repeatOf } from './claims/result';
export * from './limits';
export * from './own';
export * from './rig';
export { HAND, onRig, RIG, trialFor, TRIALS } from './sides';
export type * from './types';

import { figures, limits, measure } from '../engineering';
import { TOO_NEW } from '../engineering/problems/rules';
import type { StationId } from '../stations';
import type { PhoneDesign } from '../types';

/** What cannot be built, and gifts in the box that are of no use any more. */
const stopsOf = (d: PhoneDesign) =>
  figures(d).problems.filter((p) => p.level === 'stop' || p.title === MISFIT);
const MISFIT = 'Something in the box does not fit this phone';
const titlesOf = (d: PhoneDesign) => stopsOf(d).map((p) => p.title);

/** The body grows this far at most to make room. After that the battery gives way. In mm. */
const GROWS = 4;

const withThickness = (d: PhoneDesign, thickness: number): PhoneDesign => ({
  ...d,
  body: {
    ...d.body,
    thickness: Number(Math.min(limits.thickness.max, thickness).toFixed(1)),
  },
});
const withBattery = (d: PhoneDesign, battery: number): PhoneDesign => ({
  ...d,
  inside: { ...d.inside, battery },
});

/** The largest battery there is room for, on the steps of its slider. */
export function largestBattery(d: PhoneDesign): number {
  const { min, step } = limits.battery;
  return Math.max(min, Math.floor((measure(d).batteryRoom - 10) / step) * step);
}

/** Room for everything: a thicker body first, and a smaller battery if that is not enough. */
function roomFor(d: PhoneDesign, thickest: number): PhoneDesign {
  const { thinnest } = figures(d);
  if (thinnest <= d.body.thickness) return d;
  if (thinnest <= thickest) return withThickness(d, thinnest);
  const thick = withThickness(d, thickest);
  const less = withBattery(thick, Math.min(d.inside.battery, largestBattery(thick)));
  return withThickness(less, Math.max(thickest, figures(less).thinnest));
}

/**
 * Makes a ready-made answer fit the phone it is used on. Only what the answer itself has
 * made impossible is put right: anything that was wrong before is left for the player.
 */
export function settle(before: PhoneDesign, after: PhoneDesign): PhoneDesign {
  const known = titlesOf(before);
  const thickest = Math.min(
    limits.thickness.max,
    Math.max(before.body.thickness, after.body.thickness) + GROWS,
  );
  let d = known.includes('The insides do not fit') ? after : roomFor(after, thickest);
  for (let round = 0; round < 8; round++) {
    // When it is drawn is for the player to say, never for a remedy.
    const stop = stopsOf(d).find((p) => p.fix && p.title !== TOO_NEW && !known.includes(p.title));
    if (!stop) break;
    d = roomFor(stop.fix!.apply(d), thickest);
  }
  return d;
}

const mm = (n: number) => `${Number(n.toFixed(1))} mm`;
const UNLOCKS: Record<PhoneDesign['inside']['unlock'], string> = {
  pin: 'It opens with a code instead.',
  home: 'The fingerprint reader moves to the home button.',
  rear: 'The fingerprint reader moves to the back.',
  side: 'The fingerprint reader moves to the power key.',
  underScreen: 'The fingerprint reader moves under the screen.',
  face: 'Only the face scan stays.',
  faceAndUnder: '',
};

/** What an answer changes away from its own station, in a sentence or two. */
export function sideEffects(station: StationId, from: PhoneDesign, to: PhoneDesign): string[] {
  const grown = to.body.thickness - from.body.thickness;
  return [
    station !== 'drawing' && grown > 0.05 && `The body grows ${mm(grown)} thicker to hold it.`,
    station !== 'power' &&
      to.inside.battery < from.inside.battery &&
      `The battery shrinks to ${to.inside.battery.toLocaleString('en-GB')} mAh.`,
    station !== 'power' &&
      to.inside.wireless < from.inside.wireless &&
      'Wireless charging has to go.',
    station !== 'features' && to.inside.unlock !== from.inside.unlock && UNLOCKS[to.inside.unlock],
  ].filter((text): text is string => !!text);
}

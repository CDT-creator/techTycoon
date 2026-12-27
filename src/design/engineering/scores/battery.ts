import { along, round } from '../maths';
import { CHARGES_THROUGH, type Facts } from '../measure';
import type { Score } from '../types';
import { energy, VOLTS } from '../typical';
import { hoursOf, inline, mAh, NBSP, say, thousands, watts } from '../words';
import { type Points, tally } from './tally';

const minutesToFill = (f: Facts, power: number) => (2.2 * 60 * f.battery * VOLTS) / 1000 / power;
function duration(minutes: number): string {
  return minutes < 100
    ? `${Math.max(5, Math.round(minutes / 5) * 5)} minutes`
    : `${round(Math.round(minutes / 30) / 2, 1)} hours`;
}

/** The main reason a screen uses more power than usual. */
function screenAppetite(f: Facts): string {
  const { refresh, brightness } = f.d.display;
  const causes: Points[] = [
    [1.04, 'The screen uses a little more power than most.'],
    [f.screen.area / (f.usual.diagonal ** 2 * 2.5), 'The large screen takes more power than most.'],
    [f.panel.power, `The ${inline(f.panel.name)} is a hungry kind of screen.`],
    [
      f.resolution.power,
      `The ${f.resolution.across} lines of the screen take extra power to light.`,
    ],
    [
      1 + (refresh - f.usual.refresh) * 0.0045,
      `Running the screen at ${refresh}${NBSP}Hz costs battery life.`,
    ],
    [
      0.8 + (0.2 * brightness) / f.usual.brightness,
      `A screen this bright, at ${thousands(brightness)} nits, costs battery life.`,
    ],
  ];
  return causes.reduce((top, c) => (c[0] > top[0] ? c : top))[1];
}

export function batteryScore(f: Facts): Score {
  const { usual, drains, hours, chip, modem, year, d, battery: size } = f;
  const { charge, wireless } = d.inside;
  const grade = (h: number) =>
    along(h / usual.hours, [0, 0], [0.4, 9], [0.7, 34], [1, 54], [1.3, 68], [1.7, 78], [2.5, 84]);
  // Start from the battery in an ordinary phone, then swap in the real parts one by one.
  const rest = energy(size) / hours - drains.screen - drains.chip - drains.radio;
  const lasting = (screen: number, chipDrain: number, radio: number) =>
    grade(energy(size) / (screen + chipDrain + radio + rest));
  const ordinary = lasting(usual.screenDrain, usual.chipDrain, usual.radioDrain);
  const withScreen = lasting(drains.screen, usual.chipDrain, usual.radioDrain);
  const withChip = lasting(drains.screen, drains.chip, usual.radioDrain);
  const real = grade(hours);
  const amountOfUse = `about ${hoursOf(hours)} of mixed use`;
  const wired = d.details.port !== 'none' && charge > 0;
  const minutes = minutesToFill(f, Math.max(charge, 1));
  const works = wireless > 0 && f.back.radio >= CHARGES_THROUGH;
  return tally([
    [
      ordinary,
      say(
        size / usual.battery,
        [1.25, `${mAh(size)} is a very large battery for ${year}: ${amountOfUse}.`],
        [0.82, `The ${mAh(size)} battery gives ${amountOfUse}.`],
        [0, `${mAh(size)} is a small battery for ${year}: ${amountOfUse}.`],
      ),
    ],
    [
      Math.round(withScreen) - Math.round(ordinary),
      drains.screen < usual.screenDrain
        ? 'The screen uses less power than most, so it lasts longer.'
        : screenAppetite(f),
    ],
    [
      Math.round(withChip) - Math.round(withScreen),
      drains.chip < usual.chipDrain
        ? `The ${chip.name} uses little power.`
        : `The ${chip.name} is hungry, even in everyday use.`,
    ],
    [
      Math.round(real) - Math.round(withChip),
      drains.radio < usual.radioDrain
        ? `The ${inline(modem.name)} radio is easy on the battery.`
        : `The ${inline(modem.name)} radio drains the battery on the move.`,
    ],
    wired
      ? [
          along(charge / usual.charge, [0, 0], [0.25, 2], [0.5, 5], [1, 9], [2, 13], [4, 17]),
          say(
            charge / usual.charge,
            [1.6, `It is full again in about ${duration(minutes)}, at ${watts(charge)}.`],
            [0.6, `Filling it takes about ${duration(minutes)} at ${watts(charge)}.`],
            [0, `At ${watts(charge)} it needs about ${duration(minutes)} to fill.`],
          ),
        ]
      : [0, 'It cannot be charged with a cable.'],
    works
      ? [
          along(wireless, [5, 3], [15, 4], [50, 6]),
          `It also charges without a cable, at ${watts(wireless)}.`,
        ]
      : [along(year, [2019, 0], [2024, -2]), 'There is no charging without a cable.'],
    charge >= 120 && [-3, `Charging at ${watts(charge)} wears the battery out sooner.`],
  ]);
}

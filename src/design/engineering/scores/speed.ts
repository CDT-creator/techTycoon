import { catalog } from '../../catalog';
import { isOut, type Shelves } from '../../days';
import { along, round, share } from '../maths';
import type { Facts } from '../measure';
import type { Score } from '../types';
import { gigabytes, mm, percent, say, thousands } from '../words';
import { paceOf, standing } from '../typical';
import { tally } from './tally';

/** How hard the chip works to fill the screen. Above 1, games drop frames. */
export function strainOf(f: Facts, across = f.resolution.across): number {
  const pixels = (across * across * (f.screen.height / f.screen.width)) / 1e6;
  const able = 0.75 * f.chip.graphics ** 0.73;
  return (pixels * (f.d.display.refresh / 60)) / able;
}

/** The pace of the quickest chip that can be bought by now. The points go by the whole year. */
const quickest = (shelves: Shelves) =>
  Math.max(...catalog.chips.filter((c) => isOut(c, shelves)).map(paceOf));

export function speedScore(f: Facts): Score {
  const { chip, usual, year, heat, body } = f;
  const { ram, storage } = f.d.inside;
  const { best, slow } = usual;
  const pace = standing(paceOf(chip), slow.pace, best.pace);
  const play = standing(chip.graphics, slow.graphics, best.graphics);
  const ofBest = Math.min(1, paceOf(chip) / quickest(f.d));
  const memory = Math.log2(Math.max(ram / usual.ram, 0.01));
  const room = Math.log2(Math.max(storage / usual.storage, 0.01));
  const strain = strainOf(f);
  const kept = percent(heat.held);
  return tally([
    [
      Math.max(0, 11 + 30 * pace),
      say(
        ofBest === 1 ? 1 : pace,
        [0.95, `The ${chip.name} is as quick as any phone chip on sale.`],
        [
          0.7,
          `The ${chip.name} opens apps fast, at ${percent(ofBest)} of the speed of the best on sale.`,
        ],
        [
          0.3,
          `The ${chip.name} is quick enough in daily use, at ${percent(ofBest)} of the speed of the best on sale.`,
        ],
        [0.1, `The ${chip.name} copes with daily use, but large apps open slowly.`],
        [
          -9,
          `The ${chip.name} is slow. The best chip on sale is ${round(1 / ofBest, 1)} times as fast.`,
        ],
      ),
    ],
    [
      Math.max(0, 4 + 20 * play),
      say(
        play,
        [0.93, `Its graphics match the best of ${year}, so any game runs.`],
        [0.68, 'Most games run well on high settings.'],
        [0.35, 'Games are fine on medium settings.'],
        [0.05, 'Games need their lowest settings.'],
        [-9, 'Graphics are too weak for most games.'],
      ),
    ],
    [
      along(memory, [-4, -20], [-1, 1], [0, 8], [1, 12], [2, 14]),
      say(
        memory,
        [0.43, `${gigabytes(ram)} of memory keeps more apps open than most phones of ${year}.`],
        [-0.25, `${gigabytes(ram)} of memory is what buyers expect in ${year}.`],
        [-0.85, `${gigabytes(ram)} of memory is just enough for ${year}, with none to spare.`],
        [-1.32, `${gigabytes(ram)} of memory is a little short for ${year}.`],
        [-9, `${gigabytes(ram)} of memory is too little for ${year}, so apps keep reloading.`],
      ),
    ],
    [
      along(room, [-6, -12], [-2, 0], [0, 5], [1, 7], [2, 8]),
      say(
        room,
        [0.93, `${gigabytes(storage)} of storage is hard to fill.`],
        [-0.6, `${gigabytes(storage)} of storage is enough for most people.`],
        [-1.7, `${gigabytes(storage)} of storage fills up within a year or two.`],
        [-9, `${gigabytes(storage)} of storage fills up in weeks.`],
      ),
    ],
    [
      6 - (1 - heat.held) * 50,
      heat.held < 0.85 && body.thickness < 7
        ? `At ${mm(body.thickness)} it is very thin, but the chip only holds ${kept} of its speed.`
        : say(
            heat.held,
            [0.985, `The ${chip.name} holds full speed for as long as you play.`],
            [0.85, `It keeps ${kept} of its speed in a long game.`],
            [0.68, `Once it is warm, it slows to ${kept} of its speed.`],
            [0, `It overheats in long games and drops to ${kept} of its speed.`],
          ),
    ],
    strain > 1 && [
      -8 * share(strain - 1),
      `Filling ${thousands(f.resolution.across)} lines ${f.d.display.refresh} times a second is hard work for this chip.`,
    ],
  ]);
}

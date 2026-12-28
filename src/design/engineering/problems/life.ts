import { catalog } from '../../catalog';
import { isOut } from '../../days';
import { limits } from '../limits';
import { round, up } from '../maths';
import { BENDS, CHARGES_THROUGH, measure } from '../measure';
import { amount } from '../parts';
import { SQUARE, TWO_HANDS } from '../scores/hand';
import { coolingName, grams, hoursOf, inline, mAh, mm, NBSP, percent, watts } from '../words';
import { fix, set } from './change';
import {
  betterCooling,
  COOL,
  coolerChip,
  HEAVY,
  HOT,
  largerBattery,
  lighter,
  longerLife,
  runsFlat,
} from './remedies';
import { type Check, problem, thicker } from './rules';

/** Heat, battery life, size and signal: what living with the phone is like. */
export const lifeAdvice: Check[] = [
  (f) => {
    const { held } = f.heat;
    if (held >= HOT) return false;
    const cooling = betterCooling(f, 0.8) ?? betterCooling(f, HOT + 0.01);
    const chip = coolerChip(f, HOT + 0.02);
    return problem(
      'warn',
      'inside',
      'The chip overheats',
      `It makes ${watts(round(f.load, 1))} of heat and the phone can shed ${watts(round(f.carry, 1))}, so it drops to ${percent(held)} of its speed.`,
      cooling
        ? fix(`Use ${coolingName(cooling)}`, set('inside', { cooling: cooling.id }))
        : !!chip &&
            fix(`Use the ${chip.name}`, (d) =>
              set('inside', { chip: chip.id, ram: Math.min(d.inside.ram, chip.maxRam) })(d),
            ),
    );
  },
  (f) => {
    const { held } = f.heat;
    if (held < HOT || held >= COOL) return false;
    const cooling = betterCooling(f, COOL + 0.02);
    if (!cooling) return false;
    const change = set('inside', { cooling: cooling.id });
    return problem(
      'tip',
      'inside',
      'Better cooling would pay off',
      `The ${f.chip.name} keeps ${percent(held)} of its speed once it is warm. With ${coolingName(cooling)} it would keep ${percent(measure(change(f.d)).heat.held)}.`,
      fix(`Use ${coolingName(cooling)}`, change),
    );
  },
  (f) =>
    runsFlat(f) &&
    problem(
      'warn',
      'inside',
      'It runs flat early',
      `It lasts about ${hoursOf(f.hours)}. Most phones of ${f.year} last about ${hoursOf(f.usual.hours)}.`,
      longerLife(f),
    ),
  (f) => {
    const size = largerBattery(f);
    // A phone that runs flat has been offered a battery already.
    return (
      size > 0 &&
      !runsFlat(f) &&
      problem(
        'tip',
        'inside',
        'There is room for a larger battery',
        `The insides leave ${round(round(f.space.total, 1) - round(f.space.used, 1), 1)}${NBSP}cm³ empty.`,
        fix(`Fit ${mAh(size)}`, set('inside', { battery: size })),
      )
    );
  },
  (f) => {
    const { thickness } = f.body;
    const firm = thickness * Math.sqrt((BENDS * 1.1) / f.strength);
    const least = up(Math.max(...Object.values(f.needs), firm, limits.thickness.min));
    if (largerBattery(f) || runsFlat(f) || thickness - least < 0.5) return false;
    return problem(
      'tip',
      'body',
      'It could be thinner',
      `It is ${mm(thickness)} thick, and the insides only need ${mm(least)}.`,
      thicker(least),
    );
  },
  (f) => {
    const { thickness, height } = f.body;
    if (f.strength >= BENDS) return false;
    const firm = up(thickness * Math.sqrt((BENDS + 0.01) / f.strength));
    return problem(
      'warn',
      'body',
      'It could bend in a pocket',
      `At ${mm(height)} tall and ${mm(thickness)} thick, ${inline(f.frame.name)} is not stiff enough.`,
      firm <= limits.thickness.max && thicker(firm),
    );
  },
  (f) => {
    const most = f.usual.weight * HEAVY;
    return (
      f.weight > most &&
      problem(
        'tip',
        f.frame.density > 5 ? 'frame' : 'body',
        'It is heavy',
        `It weighs ${grams(f.weight)}. Most phones of ${f.year} weigh about ${grams(f.usual.weight)}.`,
        lighter(f, most),
      )
    );
  },
  (f) =>
    f.body.width > TWO_HANDS &&
    problem(
      'tip',
      'body',
      'It needs two hands',
      `At ${mm(f.body.width)} wide, a thumb cannot reach across.`,
      fix(`Make it ${mm(77)} wide`, set('body', { width: 77 })),
    ),
  (f) =>
    f.body.radius < SQUARE &&
    problem(
      'tip',
      'body',
      'The corners dig in',
      `A corner radius of ${mm(f.body.radius)} presses into the palm.`,
      fix('Round the corners', set('body', { radius: 9 })),
    ),
  (f) =>
    f.frame.radio < 0.5 &&
    !f.d.details.antennaLines &&
    problem(
      'warn',
      'details',
      'The frame blocks the signal',
      `${f.frame.name} stops radio waves. Thin breaks in the frame let them out.`,
      fix('Add antenna lines', set('details', { antennaLines: true })),
    ),
  (f) =>
    f.back.radio < CHARGES_THROUGH &&
    problem(
      'tip',
      'back',
      'The back weakens the signal',
      `${f.back.name} blocks radio waves, so calls drop sooner where coverage is poor.`,
    ),
  (f) => {
    const { charge, wireless } = f.d.inside;
    return (
      f.d.details.port === 'none' &&
      charge > 0 &&
      wireless > 0 &&
      problem(
        'tip',
        'inside',
        'The charging electronics do nothing',
        `Without a port, charging at ${watts(charge)} by cable is not possible.`,
        isOut(amount(catalog.charge, 0), f.d) && fix('Take them out', set('inside', { charge: 0 })),
      )
    );
  },
  (f) => {
    const { charge } = f.d.inside;
    return (
      charge >= 150 &&
      f.d.details.port !== 'none' &&
      problem(
        'warn',
        'inside',
        'Charging this fast ages the battery',
        `At ${watts(charge)} it loses a fifth of its capacity within two years.`,
        fix(`Charge at ${watts(120)}`, set('inside', { charge: 120 })),
      )
    );
  },
];

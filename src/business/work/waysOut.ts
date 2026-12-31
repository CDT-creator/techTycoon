import { catalog, priceIn } from '../../design/catalog';
import { isOut } from '../../design/days';
import type { Facts } from '../../design/engineering';
import { thickestNeed } from '../../design/engineering/budgets';
import { coolingName, inline, mAh, mm } from '../../design/engineering/words';
import { leastFor } from '../../design/selwick';
import type { PhoneDesign } from '../../design/types';
import { both, type Change, onDial, set } from './change';

/** A way to put a trouble right by giving something up. */
export interface Way {
  /** Ways that give up the same thing are one way. */
  gives:
    | 'battery'
    | 'body'
    | 'size'
    | 'speed'
    | 'light'
    | 'part'
    | 'weight'
    | 'back'
    | 'frame'
    | 'lens'
    | 'radio'
    | 'speaker'
    | 'seal'
    | 'keys';
  what: string;
  keeps: string;
  change: Change;
}
/** Ever larger changes of one kind. The first that is enough is the one to propose. */
export type Row = (Way | null)[];

export const steps = (count: number) => Array.from({ length: count }, (_, i) => i + 1);
const bodyOf = (d: PhoneDesign) => `The body of ${mm(d.body.thickness)}`;

export const smallerBattery = (d: PhoneDesign): Row =>
  steps(40).map((n) => {
    const battery = onDial('battery', d.inside.battery - n * 50);
    return battery < d.inside.battery
      ? {
          gives: 'battery',
          what: `A battery of ${mAh(battery)}`,
          keeps: bodyOf(d),
          change: set('inside', { battery }),
        }
      : null;
  });

export const thickerBody = (d: PhoneDesign, more = 0): Row =>
  steps(45).map((n) => {
    const thickness = onDial('thickness', d.body.thickness + n * 0.1);
    const battery = onDial('battery', d.inside.battery + n * more);
    if (thickness <= d.body.thickness) return null;
    return {
      gives: more ? 'weight' : 'body',
      what: more
        ? `A body of ${mm(thickness)} with a battery of ${mAh(battery)}`
        : `A body of ${mm(thickness)}`,
      keeps: more ? 'The width, and hours in hand' : 'Every part in it',
      change: both(set('body', { thickness }), set('inside', { battery })),
    };
  });

/** A little wider and taller, which spreads the same parts out. */
export const largerBody = (d: PhoneDesign, more = 0): Row =>
  steps(24).map((n) => {
    const width = onDial('width', d.body.width + n * 0.5);
    const height = onDial('height', d.body.height + n);
    const battery = onDial('battery', d.inside.battery + n * more);
    if (width <= d.body.width && height <= d.body.height) return null;
    return {
      gives: 'size',
      what: `${mm(width - d.body.width)} wider, ${mm(height - d.body.height)} taller`,
      keeps: more ? `Its ${mm(d.body.thickness)}, and holds ${mAh(battery)}` : 'Every part in it',
      change: both(set('body', { width, height }), set('inside', { battery })),
    };
  });

/** The same phone, a little less tall, which bends less. */
export const shorterBody = (d: PhoneDesign): Row =>
  steps(20).map((n) => {
    const height = onDial('height', d.body.height - n);
    return {
      gives: 'size',
      what: `${mm(d.body.height - height)} shorter`,
      keeps: bodyOf(d),
      change: set('body', { height }),
    };
  });

/** What stands in the way of a thin body can sometimes simply go, or be a flatter one. */
export function flatterPart(d: PhoneDesign, f: Facts): Row {
  const part = (what: string, keeps: string, change: Change): Way => ({
    gives: 'part',
    what,
    keeps,
    change,
  });
  const body = bodyOf(d);
  switch (thickestNeed(f)) {
    case 'socket':
      return [part('No headphone socket', body, (p) => details(p, { headphone: false }))];
    case 'stylus':
      return [part('No pen', body, (p) => details(p, { stylus: false }))];
    case 'camera': {
      const deepest = f.lenses.reduce((a, b) => (b.depth > a.depth ? b : a));
      return [
        ...steps(12).map((n) => {
          const bump = onDial('bump', d.camera.bump + n * 0.1);
          return bump > d.camera.bump
            ? part(`A camera that stands out by ${mm(bump)}`, body, set('camera', { bump }))
            : null;
        }),
        ...catalog.lenses
          .filter((l) => l.type === deepest.type && isOut(l, d) && l.depth < deepest.depth)
          .sort((a, b) => b.quality - a.quality)
          .map((l) =>
            part(
              `The flatter ${inline(l.name)} camera`,
              body,
              set('camera', {
                lenses: d.camera.lenses.map((id) => (id === deepest.id ? l.id : id)),
              }),
            ),
          ),
      ];
    }
    default:
      return [];
  }
}
const details = (d: PhoneDesign, values: Partial<PhoneDesign['details']>): PhoneDesign => ({
  ...d,
  details: { ...d.details, ...values },
});

export function cooler(f: Facts): Row {
  return catalog.coolings
    .filter((c) => isOut(c, f.d) && c.watts > f.cooling.watts && c.id !== 'fan')
    .sort((a, b) => priceIn(a, f.year) - priceIn(b, f.year))
    .map((c) => ({
      gives: 'part',
      what: coolingName(c).replace(/^./, (l) => l.toUpperCase()),
      keeps: `The ${f.chip.name} at full speed`,
      change: set('inside', { cooling: c.id }),
    }));
}
/** A dearer chip is nothing to give up, so only slower ones for about the same money count. */
const SAME_MONEY = 1.15;
export function slowerChip(d: PhoneDesign, { chip, year }: Facts): Row {
  return catalog.chips
    .filter((c) => isOut(c, d) && c.year > year - 5 && c.power < chip.power)
    .filter((c) => c.single <= chip.single && c.maxRam >= leastFor(d).ram)
    .filter((c) => priceIn(c, year) <= priceIn(chip, year) * SAME_MONEY)
    .sort((a, b) => b.single - a.single)
    .map((c) => ({
      gives: 'speed',
      what: `The ${c.name}, which runs cooler`,
      keeps: bodyOf(d),
      change: set('inside', { chip: c.id, ram: Math.min(d.inside.ram, c.maxRam) }),
    }));
}
export const dimmer = (d: PhoneDesign): Row =>
  steps(12).map((n) => {
    const brightness = onDial('brightness', d.display.brightness * (1 - n * 0.05));
    return {
      gives: 'light',
      what: `A screen of ${brightness} nits`,
      keeps: bodyOf(d),
      change: set('display', { brightness }),
    };
  });
export const biggerBattery = (d: PhoneDesign): Row =>
  steps(20).map((n) => {
    const battery = onDial('battery', d.inside.battery + n * 50);
    return {
      gives: 'weight',
      what: `A battery of ${mAh(battery)}`,
      keeps: bodyOf(d),
      change: set('inside', { battery }),
    };
  });

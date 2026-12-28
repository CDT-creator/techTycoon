import { catalog, priceIn } from '../../design/catalog';
import type { Facts } from '../../design/engineering';
import { type BudgetId, thickestNeed, tightnessOf } from '../../design/engineering/budgets';
import { coolingName, inline, mAh, mm } from '../../design/engineering/words';
import { leastFor } from '../../design/selwick';
import type { PhoneDesign } from '../../design/types';
import { factsOf } from '../../design/worked';
import { both, buildable, type Change, onDial, set } from './change';
import { REAL } from './prototype';

/** A way to put a budget right by giving something up. */
export interface Way {
  /** Ways that give up the same thing are one way. */
  gives: 'battery' | 'body' | 'size' | 'speed' | 'light' | 'part' | 'weight';
  what: string;
  keeps: string;
  change: Change;
}

const usedOf = (d: PhoneDesign, id: BudgetId) =>
  tightnessOf(factsOf(d)).find((t) => t.id === id)!.used;

/**
 * Whether a change puts the budget right for good: it holds in the real phone, or, where the
 * player had chosen a hot chip or a short day all along, it is no worse than it was drawn.
 */
function cures(before: PhoneDesign, after: PhoneDesign, id: BudgetId): boolean {
  const drawn = usedOf(before, id);
  if (usedOf(after, id) * REAL > Math.max(1, drawn) + 1e-9) return false;
  if (!factsOf(after).fits || !buildable(before, after)) return false;
  // It must not hand the same question on to another budget.
  const others = tightnessOf(factsOf(after)).filter((t) => t.id !== id);
  return others.every((t) => t.used * REAL <= Math.max(1, usedOf(before, t.id) * REAL) + 1e-9);
}

/** The first of a row of ever larger changes that is enough. */
const enough = (d: PhoneDesign, id: BudgetId, tries: (Way | null)[]): Way[] => {
  const way = tries.find((t) => t && cures(d, t.change(d), id));
  return way ? [way] : [];
};
const steps = (count: number) => Array.from({ length: count }, (_, i) => i + 1);

const smallerBattery = (d: PhoneDesign): (Way | null)[] =>
  steps(40).map((n) => {
    const battery = onDial('battery', d.inside.battery - n * 50);
    return battery < d.inside.battery
      ? {
          gives: 'battery',
          what: `A battery of ${mAh(battery)}`,
          keeps: `The body of ${mm(d.body.thickness)}`,
          change: set('inside', { battery }),
        }
      : null;
  });

const thickerBody = (d: PhoneDesign, more = 0): (Way | null)[] =>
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
const largerBody = (d: PhoneDesign, more = 0): (Way | null)[] =>
  steps(24).map((n) => {
    const width = onDial('width', d.body.width + n * 0.5);
    const height = onDial('height', d.body.height + n);
    const battery = onDial('battery', d.inside.battery + n * more);
    if (width <= d.body.width && height <= d.body.height) return null;
    return {
      gives: 'size',
      what: `A body ${mm(width - d.body.width)} wider and ${mm(height - d.body.height)} taller`,
      keeps: more
        ? `Its ${mm(d.body.thickness)}, with room for ${mAh(battery)}`
        : 'Every part in it',
      change: both(set('body', { width, height }), set('inside', { battery })),
    };
  });

/** What stands in the way of a thin body can sometimes simply go, or be a flatter one. */
function flatterPart(d: PhoneDesign, f: Facts): (Way | null)[] {
  const part = (what: string, keeps: string, change: Change): Way => ({
    gives: 'part',
    what,
    keeps,
    change,
  });
  const body = `The body of ${mm(d.body.thickness)}`;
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
          .filter((l) => l.type === deepest.type && l.year <= f.year && l.depth < deepest.depth)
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

function cooler(f: Facts): (Way | null)[] {
  return catalog.coolings
    .filter((c) => c.year <= f.year && c.watts > f.cooling.watts && c.id !== 'fan')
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
function slowerChip(d: PhoneDesign, { chip, year }: Facts): (Way | null)[] {
  return catalog.chips
    .filter((c) => c.year <= year && c.year > year - 5 && c.power < chip.power)
    .filter((c) => c.single <= chip.single && c.maxRam >= leastFor(year).ram)
    .filter((c) => priceIn(c, year) <= priceIn(chip, year) * SAME_MONEY)
    .sort((a, b) => b.single - a.single)
    .map((c) => ({
      gives: 'speed',
      what: `The ${c.name}, which runs cooler`,
      keeps: `The body of ${mm(d.body.thickness)}`,
      change: set('inside', { chip: c.id, ram: Math.min(d.inside.ram, c.maxRam) }),
    }));
}
const dimmer = (d: PhoneDesign): (Way | null)[] =>
  steps(12).map((n) => {
    const brightness = onDial('brightness', d.display.brightness * (1 - n * 0.05));
    return {
      gives: 'light',
      what: `A screen of ${brightness} nits`,
      keeps: `The body of ${mm(d.body.thickness)}`,
      change: set('display', { brightness }),
    };
  });
const biggerBattery = (d: PhoneDesign): (Way | null)[] =>
  steps(20).map((n) => {
    const battery = onDial('battery', d.inside.battery + n * 50);
    return {
      gives: 'weight',
      what: `A battery of ${mAh(battery)}`,
      keeps: `The body of ${mm(d.body.thickness)}`,
      change: set('inside', { battery }),
    };
  });

/** Everything worth trying for a budget, the likeliest first. Only what really cures it is kept. */
const tries: Record<BudgetId, (d: PhoneDesign, f: Facts) => (Way | null)[][]> = {
  space: (d) => [smallerBattery(d), thickerBody(d), largerBody(d), thickerBody(d, 10)],
  thickness: (d, f) => [
    flatterPart(d, f),
    smallerBattery(d),
    thickerBody(d),
    largerBody(d),
    thickerBody(d, 10),
  ],
  heat: (d, f) => [cooler(f), slowerChip(d, f), thickerBody(d), largerBody(d), thickerBody(d, 10)],
  hours: (d) => [biggerBattery(d), dimmer(d), thickerBody(d, 50), largerBody(d, 100)],
};

/** Two ways to put the tightest budget right by giving a little of one thing or of another. */
export function waysOut(design: PhoneDesign, id: BudgetId): Way[] {
  const f = factsOf(design);
  const found = tries[id](design, f).flatMap((row) => enough(design, id, row));
  return found.filter((w, i) => found.findIndex((o) => o.gives === w.gives) === i).slice(0, 2);
}

import { catalog, choices } from '../../catalog';
import type { Chip, Cooling, Lens, Modem } from '../../catalog/types';
import { firstOut, isOut } from '../../days';
import { type EdgeKind, edgeLayout } from '../../layout';
import { leastFor } from '../../selwick';
import type { PhoneDesign } from '../../types';
import { limits } from '../limits';
import { clamp, round, up } from '../maths';
import { BATTERY_WEIGHT, type Facts, measure } from '../measure';
import { choice, find } from '../parts';
import { article, inline, mAh, mm } from '../words';
import { type Change, each, type Fix, fix, inBox, remake, set } from './change';
import { cameraFits, LEAST_RING, ringShare, thicker } from './rules';

/** Openings and keys that must have a place on the edge, and how to do without them. */
export const EDGE_PARTS: Partial<Record<EdgeKind, [name: string, leaveOut: Change]>> = {
  port: ['charging port', set('body', { width: 72 })],
  headphone: ['headphone socket', set('details', { headphone: false })],
  stylus: ['stylus', set('details', { stylus: false })],
  tray: ['SIM tray', set('body', { height: 140 })],
  card: ['card slot', set('details', { cardSlot: false })],
  mute: ['mute switch', set('details', { sideKey: 'none' })],
  action: ['action key', set('details', { sideKey: 'none' })],
  camera: ['camera key', set('details', { sideKey: 'none' })],
  infrared: ['infrared window', set('inside', { infrared: false })],
  grille: ['speaker', set('inside', { speakers: 'mono' })],
};
/** Parts of the edge that the design asks for and the body has no room for. */
export const crowdedOut = (d: PhoneDesign) =>
  edgeLayout(d).missing.filter((kind) => kind in EDGE_PARTS);

/** Squarer corners give more straight edge. If that is not enough, something has to go. */
export function clearEdge(d: PhoneDesign, first: EdgeKind): Fix {
  const squarer = set('body', { radius: Math.min(d.body.radius, 8) });
  if (!crowdedOut(squarer(d)).length) return fix('Make the corners squarer', squarer);
  const changes: Change[] = [];
  let next = d;
  for (let kind = first; kind && changes.length < 6; kind = crowdedOut(next)[0]!) {
    changes.push(EDGE_PARTS[kind]![1]);
    next = each(...changes)(d);
  }
  if (crowdedOut(next).length) changes.push(squarer);
  return fix(`Do without the ${EDGE_PARTS[first]![0]}`, ...changes);
}

/** The smallest change that makes the insides fit: a little thicker, or a smaller battery. */
export function fitFix(f: Facts, need: number): Fix {
  const { thickness } = f.body;
  const smaller = roundDown(f.batteryRoom - 10);
  if (need - thickness > 1.2 && f.needs.layers <= thickness && smaller >= f.battery * 0.75)
    return fix(`Fit a smaller battery, ${mAh(smaller)}`, set('inside', { battery: smaller }));
  if (need <= 16) return thicker(need);
  // Far too much for this body: grow it, then take what is left out of the battery.
  const grow = set('body', {
    width: Math.max(f.body.width, 72),
    height: Math.max(f.body.height, 150),
    thickness: Math.max(f.body.thickness, 12),
  });
  const room = roundDown(measure(grow(f.d)).batteryRoom - 10);
  const size = clamp(Math.min(f.battery, room), limits.battery);
  return fix(
    `Use a larger body and ${article(mAh(size))} battery`,
    grow,
    set('inside', { battery: size }),
  );
}
const roundDown = (size: number) =>
  Math.floor(size / limits.battery.step + 1e-6) * limits.battery.step;

export function smallerCamera(f: Facts): Fix {
  const { min: least, step } = limits.scale;
  // The layout has already found the size that fits. It tries sizes 3.5% apart, hence the margin.
  const drawn = ringShare(f) * f.d.camera.scale;
  const fitting = round(Math.floor((drawn * 0.96) / LEAST_RING / step) * step, 2);
  const layouts = (['square', 'column', 'triangle'] as const).filter((id) =>
    isOut(choice('arrangement', id), f.d),
  );
  const options: Fix[] = [
    ...(fitting >= least ? [fix('Make the rings smaller', set('camera', { scale: fitting }))] : []),
    ...layouts.map((arrangement) =>
      fix(
        {
          square: 'Group the lenses in a square',
          column: 'Stack the lenses',
          triangle: 'Group the lenses closely',
        }[arrangement],
        set('camera', { arrangement, scale: Math.min(f.d.camera.scale, 0.85) }),
      ),
    ),
  ];
  return (
    options.find((option) => cameraFits(measure(option.apply(f.d)))) ??
    fix(
      'Keep only the main lens',
      set('camera', { arrangement: 'single', housing: 'none', place: 'centre', scale: least }),
      keepLenses((i) => i === 0),
    )
  );
}

/** The cheapest cooling that keeps enough of the chip's speed and still fits. */
export function betterCooling(f: Facts, goal: number): Cooling | undefined {
  const need = f.load * goal ** 2;
  const sealed = ['ip67', 'ip68'].includes(f.d.inside.water);
  return catalog.coolings
    .filter((c) => isOut(c, f.d) && !(c.id === 'fan' && sealed))
    .filter((c) => f.carry + (c.watts - f.cooling.watts) * f.coolerShare >= need)
    .sort((p, q) => p.cost - q.cost)
    .find((c) => measure(set('inside', { cooling: c.id })(f.d)).fits);
}
/** The quickest chip this body can cool. */
export function coolerChip(f: Facts, goal: number): Chip | undefined {
  const most = f.carry / goal ** 2 - f.modem.power * 0.3;
  return catalog.chips
    .filter((c) => isOut(c, f.d) && c.power <= most && c.maxRam >= leastFor(f.d).ram)
    .reduce<Chip | undefined>((top, c) => (top && top.single >= c.single ? top : c), undefined);
}
/** Another place for a fingerprint reader that cannot stay where it is, or none if there is no other. */
export function readerElsewhere(f: Facts): Fix {
  const unlock = firstOut(choices.unlock, ['side', 'rear', 'pin'], f.d);
  const says = {
    side: 'Put the reader in the power key',
    rear: 'Put the reader on the back',
    pin: 'Use a code',
  };
  return fix(says[unlock], set('inside', { unlock }));
}
/** The last year in which the masts of an old network still answered. */
export const LAST_CALL: Record<string, number> = {
  '2g': 2019,
  '2gFast': 2019,
  '3g': 2023,
  '3gFast': 2023,
};
/** The cheapest radio that nobody would call old. */
export const currentModem = (f: Facts): Modem =>
  catalog.modems
    .filter((m) => isOut(m, f.d) && m.generation >= f.usual.generation - 0.6)
    .reduce((low, m) => (m.cost < low.cost ? m : low));

/** Below this share of its speed the chip counts as overheating; above the second it is fine. */
export const HOT = 0.62;
export const COOL = 0.86;

/** Fewest lines that still look crisp on this screen. */
export const crispFrom = (f: Facts) =>
  catalog.resolutions.find(
    (r) => isOut(r, f.d) && r.across / (f.screen.width / 25.4) >= f.usual.ppi * 0.85,
  );

/** The model moves a logo down when the camera is in its place. */
export function logoCrowded(f: Facts): boolean {
  const { place, size } = f.d.brand;
  if (place !== 'centre' && place !== 'upper') return false;
  const { x, y, width, height } = f.camera().bounds;
  const half = 8 * size + 3;
  const middle = place === 'upper' ? f.body.height / 4 : 0;
  return Math.abs(x) - width / 2 < half && y - height / 2 < middle + half;
}

/** Things in the box that this phone cannot use. */
export function useless(f: Facts): string[] {
  const { port, headphone, simTray, cardSlot } = f.d.details;
  const { charge, wireless } = f.d.inside;
  const wired = port !== 'none' && charge > 0;
  const pad = wireless > 0 && inBox(f.d, 'chargerDesk');
  const misfits: Record<string, boolean> = {
    cable: port === 'none' && !pad,
    cableBraided: port === 'none' && !pad,
    charger: !wired && !pad,
    chargerFast: !wired && !pad,
    chargerDesk: !wireless,
    earphones: !headphone && (f.year < 2016 || port === 'none') && !inBox(f.d, 'adapter'),
    adapter: headphone,
    simPin: !simTray,
    memoryCard: !simTray && !cardSlot,
  };
  return f.d.box.contents.filter((id) => misfits[id]);
}

/** The battery a phone needs for ordinary life, and the body that holds it. */
export function longerLife(f: Facts): Fix | false {
  const target = Math.min(
    limits.battery.max,
    Math.ceil((f.battery * 0.85 * f.usual.hours) / Math.max(f.hours, 0.1) / 50) * 50,
  );
  if (target <= f.batteryRoom - 10)
    return fix(`Fit ${article(mAh(target))} battery`, set('inside', { battery: target }));
  const larger = measure(set('inside', { battery: target })(f.d));
  const thickness = up(Math.max(larger.needs.space, f.body.thickness));
  return (
    thickness <= f.body.thickness + 2.5 &&
    fix(
      `Fit ${mAh(target)} and make it ${mm(thickness)} thick`,
      set('inside', { battery: target }),
      set('body', { thickness }),
    )
  );
}

/** More than this many times the usual weight is heavy. */
export const HEAVY = 1.25;

/** A larger battery worth suggesting: it fits, it helps, and it does not make the phone heavy. */
export function largerBattery(f: Facts): number {
  if (!f.fits || f.hours >= f.usual.hours * 1.3) return 0;
  const grams = (f.space.lines[0]!.volume / f.battery) * BATTERY_WEIGHT;
  const spare = (f.usual.weight * HEAVY - f.weight) / grams;
  const size = Math.min(limits.battery.max, f.battery + spare, f.batteryRoom - 10);
  return size < f.battery + Math.max(300, f.battery * 0.12) ? 0 : roundDown(size);
}

/** A lighter frame, a lighter back or a battery that is not so large, if one of them is enough. */
export function lighter(f: Facts, most: number): Fix | false {
  const frame = isOut(find.frame('titanium'), f.d) ? 'titanium' : 'aluminium';
  const back = isOut(find.back('glass'), f.d) && !f.d.details.openBack ? 'glass' : 'polycarbonate';
  const grams = (f.space.lines[0]!.volume / f.battery) * BATTERY_WEIGHT;
  const battery = Math.max(limits.battery.min, roundDown(f.battery - (f.weight - most) / grams));
  const lasts = (f.hours * battery) / f.battery >= f.usual.hours;
  const swaps: [boolean, Fix][] = [
    [
      f.frame.density > 5,
      fix(`Use ${article(inline(find.frame(frame).name))} frame`, remake('frame', frame)),
    ],
    [
      f.back.density > 3.5,
      fix(`Use ${article(inline(find.back(back).name))} back`, remake('back', back)),
    ],
    [lasts, fix(`Fit a smaller battery, ${mAh(battery)}`, set('inside', { battery }))],
  ];
  const works = swaps.find(([helps, { apply }]) => helps && measure(apply(f.d)).weight <= most);
  return !!works && works[1];
}

export const runsFlat = (f: Facts) => f.days < 1;

/** Things buyers would complain about, and things that could be better. */

export const keepLenses =
  (keep: (index: number) => boolean): Change =>
  (d) =>
    set('camera', { lenses: d.camera.lenses.filter((_, i) => keep(i)) })(d);

/** A sensible main camera for the year that fits this body. */
export function everydayLens(f: Facts): Lens {
  const depth =
    f.body.thickness + f.body.bump - (f.lensReach - Math.max(...f.lenses.map((l) => l.depth)));
  return catalog.lenses
    .filter((l) => l.type === 'wide' && isOut(l, f.d) && l.depth <= depth)
    .filter((l) => l.quality <= f.usual.best.wide * 0.75 && l.ring <= 1)
    .reduce((top, l) => (l.quality > top.quality ? l : top), catalog.lenses[0]!);
}

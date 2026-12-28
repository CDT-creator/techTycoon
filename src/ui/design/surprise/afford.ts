import { marketOf } from '../../../design/buyers';
import { figures, LEAST_MARKUP } from '../../../design/engineering';
import { template } from '../../../design/templates';
import type { PhoneDesign } from '../../../design/types';
import { remake } from '../paint';

const costOf = (d: PhoneDesign) => figures(d).cost.total;
/** The most a phone may cost to make if the people it is for are to buy it. */
const purseOf = ({ aim, year }: PhoneDesign) => marketOf(aim, year).price[1] / LEAST_MARKUP;
export const affordable = (d: PhoneDesign) => costOf(d) <= purseOf(d);

/** One thing after another as the plain phone of the year has it. The looks stay as they were. */
const SWAPS: ((d: PhoneDesign, plain: PhoneDesign) => PhoneDesign)[] = [
  (d, { inside: { chip, ram, cooling } }) => ({
    ...d,
    inside: { ...d.inside, chip, ram, cooling },
  }),
  (d, { inside: { storage } }) => ({ ...d, inside: { ...d.inside, storage } }),
  (d, { inside: { modem } }) => ({ ...d, inside: { ...d.inside, modem } }),
  (d, { inside: { unlock }, front: { button } }) => ({
    ...d,
    inside: { ...d.inside, unlock },
    front: { ...d.front, button },
  }),
  (d, { inside: { speakers, haptics, water } }) => ({
    ...d,
    inside: { ...d.inside, speakers, haptics, water },
  }),
  (d, { inside: { charge, wireless } }) => ({
    ...d,
    inside: { ...d.inside, charge, wireless },
  }),
  (d, { display: { panel, resolution, refresh, brightness } }) => ({
    ...d,
    display: { ...d.display, panel, resolution, refresh, brightness, curve: 0 },
  }),
  (d, { display: { glass, cutout, bezelSide, bezelTop, bezelBottom } }) => ({
    ...d,
    display: { ...d.display, glass, cutout, bezelSide, bezelTop, bezelBottom },
  }),
  (d, { camera: { lenses, arrangement, housing, place, bump, flash } }) => ({
    ...d,
    camera: { ...d.camera, lenses, arrangement, housing, place, bump, flash },
  }),
  (d, { front: { selfie } }) => ({ ...d, front: { ...d.front, selfie } }),
  (d, { frame }) => remake('frame', frame.material)(d),
  (d, { back }) => remake('back', back.material)(d),
];

/** Plainer parts where they save most, until the buyers can pay for it. */
export function withinReach(d: PhoneDesign): PhoneDesign {
  const [cost, purse] = [costOf(d), purseOf(d)];
  if (cost <= purse) return d;
  const plain = template(d.year, 'entry', d.day);
  const savings = SWAPS.map((swap) => ({ swap, by: cost - costOf(swap(d, plain)) }))
    .filter(({ by }) => by > 0)
    .sort((a, b) => b.by - a.by);
  let next = d;
  for (const { swap } of savings) {
    next = swap(next, plain);
    if (costOf(next) <= purse) break;
  }
  return next;
}

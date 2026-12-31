import { catalog } from '../../design/catalog';
import { type Arriving, isOut } from '../../design/days';
import type { ScoreId } from '../../design/engineering';
import { largestBattery, settle } from '../../design/templates/settle';
import { inline, mAh } from '../../design/engineering/words';
import { fitFor } from '../../design/suits';
import type { BuyerId, PhoneDesign } from '../../design/types';
import { factsOf, figuresOf, stopsOf } from '../../design/worked';
import { levelIn } from '../level';
import { hundredth } from '../rounding';
import type { Cents, Place } from '../types';
import { PLACE_OF } from './places';

type Change = (d: PhoneDesign) => PhoneDesign;
type Idea = [what: string, change: Change, place?: Place];

/** A change that would have helped, and what it would have done. */
export interface Cure {
  /** "A 5 MP autofocus main camera". */
  what: string;
  /** Points of Fit won. */
  gain: number;
  /** What it adds to the cost of a phone, with everything it brings along. */
  cost: Cents;
  place: Place;
  /** The phone with it. */
  change: Change;
}

type Group = 'inside' | 'display' | 'camera' | 'body' | 'frame' | 'back' | 'front' | 'details';
const set =
  <K extends Group>(group: K, values: Partial<PhoneDesign[K]>): Change =>
  (d) => ({ ...d, [group]: { ...d[group], ...values } });

/** Parts that could have gone into a phone, and not so old that nobody would fit them. */
const AGE = 5;
const current = <T extends Arriving>(list: T[], d: PhoneDesign) =>
  list.filter((o) => isOut(o, d) && o.year > d.year - AGE);

/** What a maker would try first for each score. */
const ideas: Record<ScoreId, (d: PhoneDesign) => Idea[]> = {
  speed: (d) => [
    ...current(catalog.chips, d).map((c): Idea => [
      `The ${c.name}`,
      set('inside', { chip: c.id, ram: Math.min(d.inside.ram, c.maxRam) }),
    ]),
    ...current(catalog.coolings, d).map((c): Idea => [
      `Cooling by ${inline(c.name)}`,
      set('inside', { cooling: c.id }),
      { at: 'lab', bench: 'core', page: 'cooling' },
    ]),
  ],
  screen: (d) =>
    current(catalog.panels, d).map((p) => [
      `The ${inline(p.name)} screen`,
      set('display', {
        panel: p.id,
        refresh: Math.min(d.display.refresh, p.maxRefresh),
        brightness: Math.min(d.display.brightness, p.maxBrightness),
      }),
    ]),
  camera: (d) =>
    current(catalog.lenses, d)
      .filter((l) => l.type === 'wide')
      .map((l) => [
        `The ${inline(l.name)} main camera`,
        set('camera', { lenses: [l.id, ...d.camera.lenses.slice(1)] }),
      ]),
  battery: (d) =>
    [1.15, 1.3, 1.5]
      .map((by) => Math.round((d.inside.battery * by) / 50) * 50)
      .map((battery) => [`A battery of ${mAh(battery)}`, set('inside', { battery })]),
  build: (d) => [
    ...current(catalog.backs, d).map((b): Idea => [
      `A back of ${inline(b.name)}`,
      set('back', { material: b.id, finish: b.finishes[0]! }),
    ]),
    ...current(catalog.frames, d).map((m): Idea => [
      `A frame of ${inline(m.name)}`,
      set('frame', { material: m.id, finish: m.finishes[0]! }),
      { at: 'lab', bench: 'materials', page: 'frame' },
    ]),
  ],
  comfort: (d) => {
    const { thickness, width, height } = d.body;
    const thinner = Math.max(4.5, Number((thickness - 1).toFixed(1)));
    const lighter = Math.min(
      d.inside.battery,
      largestBattery(set('body', { thickness: thinner })(d)),
    );
    return [
      [
        `A body 1\u00a0mm thinner, with a battery of ${mAh(lighter)}`,
        (p) => set('inside', { battery: lighter })(set('body', { thickness: thinner })(p)),
        { at: 'lab', bench: 'drawing', page: 'thickness' },
      ],
      ['A body 3\u00a0mm narrower', set('body', { width: width - 3, height: height - 3 })],
    ];
  },
  extras: (d) => [
    ['Speakers on both sides', set('inside', { speakers: 'stereo' })],
    ['A precise buzzer', set('inside', { haptics: 'precise' })],
    [
      'A longer promise of support',
      (p) => ({ ...p, software: { support: p.software.support + 1 } }),
      { at: 'lab', bench: 'software', page: 'promise' },
    ],
    ...(d.year >= 2014 ? ([['Paying in shops', set('inside', { nfc: true })]] as Idea[]) : []),
    ...current(catalog.modems, d).map((m): Idea => [
      `A ${m.name} radio`,
      set('inside', { modem: m.id }),
      { at: 'lab', bench: 'core', page: 'radio' },
    ]),
  ],
};

/** A gain smaller than this is not worth a sentence. */
const WORTH = 0.05;
/** What a point of Fit may cost before a cure is worse than the illness, in dollars of 2007. */
const DEAR = 40;

/**
 * The change that would have helped one weak score the most for its money, tried on the phone
 * itself. What it brings along counts too: a deeper camera makes a thicker body.
 */
export function cureFor(design: PhoneDesign, group: BuyerId, score: ScoreId): Cure | null {
  const before = fitFor(design, group).exact;
  const { total } = figuresOf(design).cost;
  const tried = ideas[score](design).flatMap(([what, change, place]) => {
    const after = settle(design, change(design));
    if (stopsOf(after).length || !factsOf(after).fits) return [];
    const gain = hundredth(fitFor(after, group).exact - before);
    const cost = Math.round((figuresOf(after).cost.total - total) * 100);
    return gain >= WORTH
      ? [{ what, gain, cost, place: place ?? PLACE_OF[score], change: () => after }]
      : [];
  });
  const point = DEAR * levelIn(design.year);
  const worth = ({ gain, cost }: Cure) => gain * point - Math.max(cost, 0) / 100;
  return tried
    .filter((c) => worth(c) > 0)
    .reduce<Cure | null>((best, c) => (best && worth(best) >= worth(c) ? best : c), null);
}

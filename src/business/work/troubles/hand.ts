import { catalog, priceIn } from '../../../design/catalog';
import type { Material } from '../../../design/catalog/types';
import { type Arriving, isNew, isOut } from '../../../design/days';
import type { Facts } from '../../../design/engineering';
import { grams, inline, mm, NBSP } from '../../../design/engineering/words';
import type { PhoneDesign } from '../../../design/types';
import { hundredth } from '../../rounding';
import { remake, set } from '../change';
import {
  dimmer,
  largerBody,
  type Row,
  shorterBody,
  smallerBattery,
  thickerBody,
  type Way,
} from '../waysOut';
import type { Kind } from './kinds';

const fresh = (f: Facts, by: number, ...parts: Arriving[]) =>
  parts.filter((p) => isNew(p, f.d)).length * by;
/** Another material for about the same money, the nicest to touch first. */
function materials(f: Facts, part: 'back' | 'frame', better: (m: Material) => boolean): Row {
  const list = part === 'back' ? catalog.backs : catalog.frames;
  const most = priceIn(f[part], f.year) * 1.3 + 2;
  return list
    .filter((m) => isOut(m, f.d) && better(m) && priceIn(m, f.year) <= most)
    .toSorted((a, b) => b.feel - a.feel)
    .map((m): Way => ({
      gives: part,
      what: `A ${part} of ${inline(m.name)}`,
      keeps: part === 'back' ? 'The frame, and all inside' : 'The back, and all inside',
      change: remake(part, m.id),
    }));
}

/** Share of the signal that gets out of the body. */
const gets = (f: Facts) =>
  1 -
  (1 - f.back.radio) * 0.5 -
  (f.frame.radio < 0.5 ? (f.d.details.antennaLines ? 0.05 : 0.3) : 0);

/** Decibels a set of speakers is drawn for, and those the air behind it carries without a buzz. */
const LOUD = { mono: 72, loud: 77, stereo: 75.5, quad: 79 };
const carries = (f: Facts) =>
  64 + 1.5 * f.body.thickness + 0.8 * Math.max(0, f.space.total - f.space.used);
const speaker = (id: PhoneDesign['inside']['speakers'], what: string): Way => ({
  gives: 'speaker',
  what,
  keeps: 'The body, and every other part',
  change: set('inside', { speakers: id }),
});

/** Up to this many times the usual weight people carry a phone without a word. */
const HEAVY = 1.12;
/** Millimetres that a phone may give when somebody sits on it, and what one of strength 1 gives. */
const GIVES = { allowed: 1, plain: 0.62 };

/** What shows only when somebody holds the first one, rings with it and sits down on it. */
export const byHand: Kind[] = [
  {
    id: 'signal',
    place: { at: 'lab', bench: 'core', page: 'radio' },
    drawn: (f) => ({ need: 42 + 2 * f.modem.generation, have: 100 * gets(f) }),
    slips: (f) => 0.1 + fresh(f, 0.06, f.modem) + fresh(f, 0.04, f.back, f.frame),
    usual: 0.08,
    step: 1,
    says: (f, { have, need }) =>
      `${Math.round(have)}% of the signal gets out past the ${inline((f.back.radio < f.frame.radio ? f.back : f.frame).name)}. ${f.modem.name} wants ${Math.round(need)}%.`,
    paid: 'An aerial made to measure',
    tries: (_, f) => [
      materials(f, 'back', (m) => m.radio > Math.max(0.8, f.back.radio)),
      [
        f.d.details.antennaLines
          ? null
          : {
              gives: 'frame',
              what: 'Aerial lines in the frame',
              keeps: 'The metal, but for the lines',
              change: set('details', { antennaLines: true }),
            },
        ...materials(f, 'frame', (m) => m.radio > Math.max(0.8, f.frame.radio)),
      ],
      catalog.modems
        .filter((m) => isOut(m, f.d) && m.generation < f.modem.generation && m.generation >= 3)
        .toSorted((a, b) => b.generation - a.generation)
        .map((m) => ({
          gives: 'radio',
          what: `A ${m.name} radio, which asks for less`,
          keeps: 'Every material',
          change: set('inside', { modem: m.id }),
        })),
    ],
  },
  {
    id: 'light',
    place: { at: 'lab', bench: 'display', page: 'light' },
    drawn: (f) => ({ need: f.d.display.brightness, have: f.panel.maxBrightness * 1.04 }),
    slips: (f) => 0.06 + fresh(f, 0.06, f.panel) + (f.panel.kind === 'oled' ? 0.02 : 0),
    usual: 0.06,
    step: 10,
    says: (f, { have }) =>
      `The screen gets no brighter than ${Math.round(have / 10) * 10} nits. ${f.d.display.brightness} were promised.`,
    paid: 'The brightest of every lot',
    tries: (d, f) => [
      dimmer(d),
      catalog.panels
        .filter((p) => isOut(p, d) && p.maxBrightness > f.panel.maxBrightness)
        .filter((p) => p.maxRefresh >= d.display.refresh && (p.flexible || !f.panel.flexible))
        .toSorted((a, b) => priceIn(a, f.year) - priceIn(b, f.year))
        .map((p) => ({
          gives: 'part',
          what: `The ${inline(p.name)} screen`,
          keeps: `Its ${d.display.brightness} nits`,
          change: set('display', { panel: p.id }),
        })),
    ],
  },
  {
    id: 'sound',
    place: { at: 'lab', bench: 'features', page: 'sound' },
    drawn: (f) => ({ need: LOUD[f.d.inside.speakers], have: carries(f) }),
    slips: (f) => (f.d.inside.speakers === 'mono' ? 0.02 : 0.055),
    usual: 0.035,
    step: 1,
    says: (_, { need, have }) =>
      `The speaker buzzes from ${Math.round(have)}${NBSP}dB on. It was drawn for ${Math.round(need)}${NBSP}dB.`,
    paid: 'A sound chamber made to measure',
    tries: (d) => [
      [
        d.inside.speakers === 'quad' ? speaker('stereo', 'Two speakers instead of four') : null,
        d.inside.speakers === 'mono' ? null : speaker('mono', 'One plain speaker'),
      ],
      smallerBattery(d),
      thickerBody(d),
    ],
  },
  {
    id: 'weight',
    place: { at: 'lab', bench: 'drawing', page: 'size' },
    drawn: (f) => ({ need: f.weight, have: f.usual.weight * HEAVY }),
    slips: (f) => 0.05 + fresh(f, 0.02, f.back, f.frame),
    usual: 0.05,
    step: 1,
    says: (_, { need }, over) =>
      `The prototype weighs ${grams(need)}. That is ${grams(over)} more than people put up with this year.`,
    paid: 'Walls milled thinner by hand',
    tries: (d, f) => [
      smallerBattery(d),
      materials(f, 'back', (m) => m.density < f.back.density * 0.8),
      materials(f, 'frame', (m) => m.density < f.frame.density * 0.8),
    ],
  },
  {
    id: 'frame',
    place: { at: 'lab', bench: 'materials', page: 'frame' },
    drawn: (f) => ({ need: GIVES.plain / Math.max(f.strength, 0.1), have: GIVES.allowed }),
    slips: (f) => 0.08 + fresh(f, 0.05, f.frame),
    usual: 0.09,
    step: 0.1,
    says: (_, { need }) =>
      `It gives by ${mm(hundredth(need))} when somebody sits down on it. One is as much as the glass takes.`,
    paid: 'A steel plate under the screen',
    tries: (d, f) => [
      thickerBody(d),
      materials(f, 'frame', (m) => m.toughness > f.frame.toughness),
      shorterBody(d),
      largerBody(d),
    ],
  },
];

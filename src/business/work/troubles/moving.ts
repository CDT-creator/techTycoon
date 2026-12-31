import { catalog } from '../../../design/catalog';
import { isNew, isOut } from '../../../design/days';
import type { Facts } from '../../../design/engineering';
import { choice } from '../../../design/engineering/parts';
import { inline, mm, NBSP } from '../../../design/engineering/words';
import type { FrontButton } from '../../../design/types';
import { onDial, set } from '../change';
import { steps, thickerBody, type Way } from '../waysOut';
import type { Kind } from './kinds';

/** Lenses that move to focus or to keep still have to have a little play. */
const moves = (l: Facts['lenses'][number]) => !/fixed|basic|simple|sensor|scanner/.test(l.name);
/** Millimetres of play: of any moving lens, for each of its depth, for every further one, less what a deep seat holds. */
const PLAY = { from: 0.11, deep: 0.02, more: 0.02, seat: 0.03, allowed: 0.266 };
function playOf(f: Facts): number | null {
  const moving = f.lenses.filter(moves);
  if (!moving.length) return null;
  const deepest = Math.max(...moving.map((l) => l.depth));
  return (
    PLAY.from + PLAY.deep * deepest + PLAY.more * (moving.length - 1) - PLAY.seat * f.body.bump
  );
}
const deepestOf = (f: Facts) =>
  f.lenses.filter(moves).reduce((a, b) => (b.depth > a.depth ? b : a));

/** Grams that a thumb needs for the keys at the side, and those it is ready to give. */
const SEALS = { none: 0, splash: 8, ip67: 26, ip68: 34 };
const KEYS = { none: 0, mute: 5, action: 8, camera: 14, both: 18 };
const FORCE = { plain: 92, thin: 5, allowed: 130 };

/** The same for the buttons under the screen, which have a film and a dome between them and the board. */
const UNDER: Partial<Record<FrontButton, number>> = {
  letters: 121,
  keys: 117,
  arrows: 113,
  trackball: 110,
  pill: 108,
  round: 106,
};
/** Grams a millimetre of body saves, because a key can travel in it. */
const TRAVEL = 4;
const PUSH = { from: 12, allowed: 122 };
const wayOf = (id: FrontButton): Way => ({
  gives: 'keys',
  what: { round: 'One round button instead', pill: 'One slim button instead' }[id as 'round'],
  keeps: 'The body, and all inside',
  change: set('front', { button: id }),
});

/** What is wrong with parts that move: the lens in its seat, and whatever a thumb presses. */
export const moving: Kind[] = [
  {
    id: 'lens',
    place: { at: 'lab', bench: 'optics', page: 'lenses' },
    drawn: (f) => {
      const need = playOf(f);
      return need === null ? null : { need, have: PLAY.allowed };
    },
    slips: (f) => 0.06 + f.lenses.filter((l) => moves(l) && isNew(l, f.d)).length * 0.08,
    usual: 0.08,
    step: 0.01,
    says: (f, _, over) =>
      `The ${inline(deepestOf(f).name)} camera rattles. Its lens has ${over.toFixed(2)}${NBSP}mm more play than it should.`,
    paid: 'A mount made to measure',
    tries: (d, f) => [
      steps(20).map((n) => {
        const bump = onDial('bump', d.camera.bump + n * 0.1);
        return bump > d.camera.bump
          ? {
              gives: 'body',
              what: `A deeper seat, which stands out by ${mm(bump)}`,
              keeps: 'Every camera',
              change: set('camera', { bump }),
            }
          : null;
      }),
      catalog.lenses
        .filter((l) => l.type === 'wide' && isOut(l, d) && l.quality < f.lenses[0]!.quality)
        .toSorted((a, b) => b.quality - a.quality)
        .map((l) => ({
          gives: 'lens',
          what: `The ${inline(l.name)} camera`,
          keeps: `The body of ${mm(d.body.thickness)}`,
          change: set('camera', { lenses: [l.id, ...d.camera.lenses.slice(1)] }),
        })),
      [
        d.camera.lenses.length > 1
          ? {
              gives: 'part',
              what: 'One camera fewer',
              keeps: `The ${inline(f.lenses[0]!.name)} camera`,
              change: set('camera', { lenses: d.camera.lenses.slice(0, -1) }),
            }
          : null,
      ],
    ],
  },
  {
    id: 'keys',
    place: { at: 'lab', bench: 'features', page: 'keys' },
    drawn: (f) => ({
      need:
        FORCE.plain +
        SEALS[f.d.inside.water] +
        KEYS[f.d.details.sideKey] +
        FORCE.thin * Math.max(0, 9 - f.body.thickness),
      have: FORCE.allowed,
    }),
    slips: (f) => (f.d.inside.water === 'none' ? 0.05 : 0.11),
    usual: 0.09,
    step: 1,
    says: (_, { need, have }) =>
      `The keys at the side are stiff. They take a push of ${Math.round(need)}${NBSP}g, and thumbs give up at ${have}${NBSP}g.`,
    paid: 'Springs made to measure',
    tries: (d) => [
      [
        d.details.sideKey === 'none'
          ? null
          : {
              gives: 'keys',
              what: 'One key fewer at the side',
              keeps: 'The seals, and the body',
              change: set('details', { sideKey: 'none' }),
            },
      ],
      (['ip67', 'splash', 'none'] as const)
        .filter((water) => SEALS[water] < SEALS[d.inside.water])
        .map((water) => ({
          gives: 'seal',
          what: { ip67: 'Seals for the sink', splash: 'Seals for rain', none: 'No seals' }[water],
          keeps: 'Every key, and the body',
          change: set('inside', { water }),
        })),
      thickerBody(d),
    ],
  },
  {
    id: 'buttons',
    place: { at: 'lab', bench: 'features', page: 'keys' },
    drawn: (f) => {
      const plain = UNDER[f.d.front.button];
      if (!plain) return null;
      return { need: plain - TRAVEL * (f.body.thickness - PUSH.from), have: PUSH.allowed };
    },
    slips: () => 0.1,
    usual: 0.05,
    step: 1,
    says: (_, { need, have }) =>
      `The buttons under the screen are stiff. They take a push of ${Math.round(need)}${NBSP}g, and thumbs give up at ${have}${NBSP}g.`,
    paid: 'Domes made to measure',
    tries: (d) => [
      (['pill', 'round'] as const)
        .filter((id) => id !== d.front.button && isOut(choice('frontButton', id), d))
        .map(wayOf),
      thickerBody(d),
      thickerBody(d, 10),
    ],
  },
];

import type { ScoreId } from '../../design/engineering';
import { capital, grams, inline, mm, NBSP } from '../../design/engineering/words';
import { flatAt } from '../../design/engineering';
import type { StationId } from '../../design/stations';
import { fitFor } from '../../design/suits';
import type { PhoneDesign } from '../../design/types';
import { factsOf, figuresOf } from '../../design/worked';
import type { Product } from '../types';
import { colourName } from '../verdict/colours';
import { freshIn } from '../verdict/first';
import { reviewOf } from '../review';
import { called } from '../words';
import { count, upper } from './grammar';

/** The part of the phone that a line is about, for the camera to go to. */
export type Shown =
  | 'whole'
  | 'back'
  | 'edge'
  | 'screen'
  | 'lenses'
  | 'battery'
  | 'chip'
  | 'cooling'
  | 'radio'
  | 'reader';

/** One thing that a phone does well: a few words as large as they go, and one line that is true. */
export interface Best {
  shown: Shown;
  big: string;
  line: string;
}
type Candidate = Best & { strength: number };

/** So many are shown on the day it comes out. */
export const HIGHLIGHTS = 3;

const FROM: Partial<Record<StationId, Shown>> = {
  optics: 'lenses',
  display: 'screen',
  materials: 'back',
  features: 'reader',
};

/**
 * The best things about a phone, the best of all last, for the evening on which its maker shows it. They
 * come from the verdict: what nobody else has, then what is better than its buyers ask for. A phone that is
 * good at nothing still has a size, a weight and a screen, and those are true as well.
 */
export function bestOf(product: Product, design: PhoneDesign): Best[] {
  const all = [...firsts(product, design), ...strengths(product, design), ...plain(design)];
  const chosen: Candidate[] = [];
  for (const one of all.sort((a, b) => b.strength - a.strength)) {
    if (chosen.length === HIGHLIGHTS) break;
    if (!chosen.some(({ shown }) => shown === one.shown)) chosen.push(one);
  }
  let alone = 0;
  return chosen
    .reverse()
    .map(({ shown, big, line }) => ({ shown, big, line: line || ALONE[alone++]! }));
}

/** Three ways to say that nobody else has it, so that an evening full of news does not repeat itself. */
const ALONE = [
  'Ours is the first phone to have it.',
  'You will not find it in any other phone today.',
  'Nobody else sells it yet.',
];

/** Being first, or ahead of everything in the shops. */
function firsts(product: Product, design: PhoneDesign): Candidate[] {
  const f = factsOf(design);
  const { battery } = figuresOf(design);
  const won = reviewOf(product, design).parts.design.lines.flatMap((l) => l.about ?? []);
  const ahead: (Candidate & { about: string })[] = [
    {
      about: 'hours',
      strength: 9,
      shown: 'battery',
      big: `${battery.hours} hours of use`,
      line: 'Nothing else on sale runs as long.',
    },
    {
      about: 'thinnest',
      strength: 9,
      shown: 'edge',
      big: mm(f.body.thickness),
      line: 'The thinnest phone in the shops.',
    },
    {
      about: 'pictures',
      strength: 8.5,
      shown: 'lenses',
      big: `${f.lenses[0]!.megapixels}${NBSP}MP`,
      line: 'No phone on sale takes better pictures.',
    },
    {
      about: 'screen',
      strength: 8.5,
      shown: 'screen',
      big: inches(f.screen.diagonal),
      line: 'No screen on sale looks better.',
    },
    {
      about: 'quick',
      strength: 8,
      shown: 'chip',
      big: f.chip.name,
      line: 'Nothing on sale is quicker.',
    },
  ];
  const fresh = freshIn(design, product).map(({ what, bench }, i): Candidate => ({
    strength: 7.5 - i / 10,
    shown: shownOf(what, bench),
    big: upper(what),
    // Said once it is known how many of these there are.
    line: '',
  }));
  return [...ahead.filter(({ about }) => won.includes(about as (typeof won)[number])), ...fresh];
}
/** Where a new part is seen, by the bench it comes from and the words for it. */
function shownOf(what: string, bench: StationId): Shown {
  if (what.startsWith('a frame')) return 'edge';
  if (what.endsWith('front camera')) return 'screen';
  if (bench !== 'core') return FROM[bench] ?? 'whole';
  if (/\dG/.test(what)) return 'radio';
  return /chamber|pipe|sheet|film|foil|graphite|plate|fan|loop|tray/.test(what)
    ? 'cooling'
    : 'chip';
}

/** Better than its buyers ask for, the most telling first. */
function strengths(product: Product, design: PhoneDesign): Candidate[] {
  const f = factsOf(design);
  const who = called(product.group);
  const { battery } = figuresOf(design);
  const says: Record<ScoreId, Best | null> = {
    battery: {
      shown: 'battery',
      big: `${battery.hours} hours of use`,
      line: `Full on Monday morning, and not flat before ${flatAt(battery.days).text}.`,
    },
    camera: {
      shown: 'lenses',
      big: `${f.lenses[0]!.megapixels}${NBSP}MP`,
      line: `Better pictures than ${who} ask for.`,
    },
    screen: {
      shown: 'screen',
      big: inches(f.screen.diagonal),
      line: `${upper(inline(f.panel.name))}, ${Math.round(f.screen.ppi)} dots to the inch.`,
    },
    speed: {
      shown: 'chip',
      big: f.chip.name,
      line: `Quicker than ${who} ask for.`,
    },
    build: {
      shown: 'back',
      big: f.back.name,
      line:
        f.frame.name === f.back.name
          ? 'Front to back, made to be used.'
          : `And a frame of ${inline(f.frame.name)}, made to be used.`,
    },
    comfort: {
      shown: 'edge',
      big: grams(f.weight),
      line: `And easy to hold, at ${mm(f.body.thickness)}.`,
    },
    // Many small things make up the last score, and no picture shows them all.
    extras: null,
  };
  return fitFor(design, product.group).lines.flatMap(({ score, effect }) => {
    const said = says[score];
    return effect > 0 && said ? [{ ...said, strength: 4 + effect }] : [];
  });
}

/** What can be said of any phone. */
function plain(design: PhoneDesign): Candidate[] {
  const f = factsOf(design);
  const { battery } = figuresOf(design);
  return [
    {
      strength: 3,
      shown: 'back',
      big: colourName(design.back.colour),
      line: `${capital(inline(f.back.name))}, in a colour we chose ourselves.`,
    },
    {
      strength: 2.5,
      shown: 'screen',
      big: inches(f.screen.diagonal),
      line: 'From corner to corner. We measured it.',
    },
    {
      strength: 2,
      shown: 'edge',
      big: grams(f.weight),
      line: `And ${mm(f.body.thickness)} thick. Bring a pocket.`,
    },
    {
      strength: 1.5,
      shown: 'battery',
      big: `${battery.hours} hours of use`,
      line: 'On one charge, if you do not talk too much.',
    },
    {
      strength: 1,
      shown: 'lenses',
      big: `${f.lenses[0]!.megapixels}${NBSP}MP`,
      line: `${f.lenses.length === 1 ? 'It has a camera' : `It has ${count(f.lenses.length)} cameras`}, and we have pictures to prove it.`,
    },
  ];
}

const inches = (n: number) => `${n.toFixed(1)} inches`;

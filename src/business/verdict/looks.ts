import type { Facts } from '../../design/engineering';
import { inline, mm } from '../../design/engineering/words';
import type { BackPattern, BuyerId, PhoneDesign } from '../../design/types';
import { factsOf } from '../../design/worked';
import type { Line, Place, Topic } from '../types';
import { colourName, type Mood, moodOf, twoTone } from './colours';

/** Looks that offend nobody start here. Whatever a group likes or minds moves them by a tenth. */
const START = 0.2;
const STEP = 0.1;
export const MOST_LOOKS = 0.4;

type Seen = Required<Pick<Line, 'about' | 'place'>>;
const seen = (about: Topic, place: Place): Seen => ({ about, place });
const COLOUR = seen('colour', { at: 'lab', bench: 'brand', page: 'colour' });
const TWO = { ...COLOUR, about: 'twoColours' } as const;
const PATTERN = seen('pattern', { at: 'lab', bench: 'brand', page: 'pattern' });
const BACK = seen('back', { at: 'lab', bench: 'materials', page: 'back' });
const BODY: Place = { at: 'lab', bench: 'drawing', page: 'thickness' };

const likes = (what: Seen, text: string): Line => ({ text, effect: STEP, ...what });
const minds = (what: Seen, text: string): Line => ({ text, effect: -STEP, ...what });

/** What there is to see, once, for every group to have an opinion on. */
interface Sight {
  d: PhoneDesign;
  f: Facts;
  mood: Mood;
  /** The colour by name, ready to start a sentence. */
  colour: string;
  /** How much better the materials feel than usual, as a share of the best there is. */
  feel: number;
  /** Thickness beside that of the usual phone: 1.1 is a tenth thicker. */
  thick: number;
  /** A pattern strong enough to be noticed, or none. */
  pattern: BackPattern | null;
  /** "Leather", "glossy plastic". */
  back: string;
}
function sightOf(d: PhoneDesign): Sight {
  const f = factsOf(d);
  const { pattern, patternStrength, colour } = d.back;
  return {
    d,
    f,
    mood: moodOf(colour),
    colour: colourName(colour),
    feel: (f.frame.feel + f.back.feel) / 2 - f.usual.feel,
    thick: f.body.thickness / f.usual.thickness,
    pattern: pattern === 'solid' || patternStrength < 0.2 ? null : pattern,
    back: inline(f.back.name),
  };
}

const LOUD: BackPattern[] = ['terrazzo', 'circuit', 'facets', 'dots', 'stripe', 'aurora'];
const TECHNICAL: BackPattern[] = ['circuit', 'grid', 'pinstripe', 'facets', 'stripe'];
/** Two or more colours that flow into each other or stand side by side. */
const DRAWN: BackPattern[] = ['gradient', 'twotone', 'terrazzo', 'waves', 'aurora'];
/** Materials with a story, or a joke. */
const PLAYFUL = /^(recycled|plant|cork|denim|fabric|plasticClear|plasticRibbed|birch|bamboo)/;

type Opinion = false | Line;
type Taste = (s: Sight) => Opinion[];

const bulky = ({ thick, f }: Sight) =>
  thick > 1.17 &&
  minds(seen('bulky', BODY), `At ${mm(f.body.thickness)} it is a lump next to the others.`);
const slim = ({ thick, f }: Sight) =>
  thick < 0.93 &&
  likes(seen('slim', BODY), `At ${mm(f.body.thickness)} it is slim enough to be shown round.`);

const tastes: Record<BuyerId, Taste> = {
  students: (s) => [
    s.mood === 'bright' && likes(COLOUR, `${s.colour} is a colour nobody’s father has.`),
    (s.mood === 'dark' || s.mood === 'grey') &&
      !s.pattern &&
      minds(COLOUR, `${s.colour}, and nothing on it: Mina says it looks like her father’s.`),
    !!s.pattern && likes(PATTERN, 'The pattern on the back is worth a sticker less.'),
    PLAYFUL.test(s.d.back.material) &&
      likes(BACK, `${s.f.back.name} gets a question on every bus.`),
  ],
  everyday: (s) => [
    (s.mood === 'pale' || s.mood === 'muted') &&
      likes(COLOUR, `${s.colour} goes with everything, which is what Tom wants from it.`),
    s.feel > 0.1 && likes(BACK, 'It feels like more than it costs.'),
    !!s.pattern &&
      LOUD.includes(s.pattern) &&
      minds(PATTERN, 'The pattern is loud, and it is somebody else’s taste.'),
    slim(s),
    bulky(s),
  ],
  creators: (s) => [
    (s.d.frame.colour !== s.d.back.colour && twoTone(s.d.frame.colour, s.d.back.colour)) ||
    (!!s.pattern && DRAWN.includes(s.pattern))
      ? likes(TWO, 'Two colours that somebody chose for each other.')
      : s.mood === 'grey' && minds(COLOUR, 'Grey all over. Ayo looks for the idea in it.'),
    s.feel > 0.1 && likes(BACK, `${s.f.back.name} is a material worth photographing.`),
    s.f.back.look === 'plastic' &&
      s.feel < 0.02 &&
      minds(BACK, `The ${s.back} back feels like a toy among real tools.`),
    slim(s),
    bulky(s),
  ],
  power: (s) => [
    s.mood === 'dark' && likes(COLOUR, `${s.colour} means business, or at least a benchmark.`),
    s.mood === 'pale' &&
      s.f.back.look === 'plastic' &&
      minds(COLOUR, `${s.colour} plastic does not look fast to Rhys.`),
    ['metal', 'carbon', 'rubber'].includes(s.f.back.look) &&
      likes(BACK, `${s.f.back.name} on the back: something to work with, not to look at.`),
    !!s.pattern &&
      TECHNICAL.includes(s.pattern) &&
      likes(PATTERN, 'The pattern on the back looks like it does something.'),
  ],
  business: (s) => [
    (s.mood === 'dark' || s.mood === 'grey') &&
      likes(COLOUR, `${s.colour} can lie on any table in any meeting.`),
    s.mood === 'bright' &&
      minds(COLOUR, `${s.colour} is a brave colour for a meeting about pensions.`),
    (['metal', 'leather'].includes(s.f.back.look) || s.d.back.material === 'softTouch') &&
      likes(BACK, `${s.f.back.name} feels like something a firm would sign for.`),
    !!s.pattern &&
      LOUD.includes(s.pattern) &&
      minds(PATTERN, 'The pattern on the back does not wear a tie.'),
    bulky(s),
  ],
};

const tidy = (n: number) => Math.round(n * 10) / 10;

/** Up to 0.4 for looks that suit the people it is for. */
export function looksFor(design: PhoneDesign, group: BuyerId): Line[] {
  const opinions = tastes[group](sightOf(design)).filter((line) => line !== false);
  const lines: Line[] = [{ text: 'A look that nobody objects to.', effect: START }, ...opinions];
  const sum = tidy(lines.reduce((total, { effect }) => total + effect, 0));
  if (sum > MOST_LOOKS)
    lines.push({ text: 'Looks alone earn no more than that.', effect: tidy(MOST_LOOKS - sum) });
  if (sum < 0) lines.push({ text: 'It cannot go lower.', effect: tidy(-sum) });
  return lines;
}

import { expectations, has } from '../../design/expected';
import { listed } from '../../design/engineering';
import type { BoxDesign, PhoneDesign } from '../../design/types';
import type { Line, Place } from '../types';

const BOX: Place = { at: 'box' };
const STEP = 0.1;
/** From so many fans on, a mark alone is known across a shop. */
const KNOWN = 20_000;

/** What makes opening a box slow and pleasant. Four of these are an occasion. */
const STYLE: Record<BoxDesign['style'], number> = {
  sleeve: 0,
  slim: 0,
  lid: 1,
  drawer: 1,
  tube: 1,
  magnetic: 2,
};
const PLAIN_PAPER = ['coated', 'gloss', 'kraft', 'uncoated', 'recycledGrey', 'recycledWhite'];
const OCCASION = 4;
const occasionOf = ({ style, ribbon, tray, stock }: BoxDesign) =>
  STYLE[style] + Number(ribbon) + Number(tray === 'velvet') + Number(!PLAIN_PAPER.includes(stock));

function shelfLine({ art, pattern, print }: BoxDesign, fans: number): Line {
  const line = (effect: number, text: string): Line => ({
    text,
    effect,
    place: BOX,
    about: 'lid',
  });
  if (print !== 'flat') return line(STEP, 'The print on the lid catches the light across a shop.');
  if (pattern !== 'none' || art === 'pattern')
    return line(STEP, 'The pattern on the box can be seen from the door.');
  if (art === 'device' || art === 'pair')
    return line(STEP, 'The box shows what is in it, so it sells itself.');
  if (art === 'blank') return line(0, 'A blank lid. In a shop it passes for a box of envelopes.');
  if (fans >= KNOWN) return line(STEP, 'The mark on the lid is enough. People know it.');
  return line(0, 'A mark alone on the lid says little while so few people know it.');
}

/** What people expect in the box and do not find there, by its name: "a charger". */
export const missingFrom = (design: PhoneDesign): string[] =>
  expectations(design)
    .filter((e) => e.weight === 'must' && !has(design, e))
    .map((e) => e.name.toLowerCase());

/** Up to 0.3 for the box: how it looks on a shelf, how it opens, and what is in it. */
export function boxLines(design: PhoneDesign, fans: number): Line[] {
  const { box } = design;
  const missing = missingFrom(design);
  const slow = occasionOf(box) >= OCCASION;
  return [
    shelfLine(box, fans),
    {
      text: slow
        ? 'It opens slowly, on fine paper, and people keep the box.'
        : 'It opens like any box. A ribbon, a finer paper or a better lid would make it an occasion.',
      effect: slow ? STEP : 0,
      place: BOX,
      about: 'opening',
    },
    {
      text: missing.length
        ? `${listed(missing, 'and').replace(/^./, (c) => c.toUpperCase())} should be in the box, and is not.`
        : 'Everything that people expect is in the box.',
      effect: missing.length ? 0 : STEP,
      place: BOX,
      about: 'contents',
    },
  ];
}

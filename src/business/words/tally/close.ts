import type { Story } from '../story';
import type { Bank } from '../voice';
import type { Asking } from './open';

/** Dollars by which two prices have to differ before anybody calls one of them cheaper. */
const FELT = 5;
const gapTo = (s: Story, side: 'below' | 'above') =>
  s[side] ? s[side].price - s.product.price : 0;
/** The one that suits these buyers better costs more, less, or much the same. */
const betterDearer = (s: Story) => gapTo(s, 'above') >= FELT;
const betterCheaper = (s: Story) => gapTo(s, 'above') <= -FELT;
const betterSame = (s: Story) => !!s.above && Math.abs(gapTo(s, 'above')) < FELT;
const worseDearer = (s: Story) => gapTo(s, 'below') >= FELT;
const worseCheaper = (s: Story) => gapTo(s, 'below') <= -FELT;
const worseSame = (s: Story) => !!s.below && Math.abs(gapTo(s, 'below')) < FELT;
const alone = (s: Story) => !s.above;
const well = (s: Story) => s.by <= 0;
const badly = (s: Story) => s.by > 0;

/** The phones on either side of it in the shop window, with their prices. */
export const beside: Bank = [
  [
    (s) => betterDearer(s) && well(s),
    'The next step up is the {above} from {aboveMaker}, and that step costs {aboveGap}.',
  ],
  [
    (s) => betterDearer(s) && well(s),
    '{AboveMaker} will sell you more phone. It is called the {above}, and it is {abovePrice}.',
  ],
  [
    (s) => betterDearer(s) && s.by >= 5,
    'For {aboveGap} more there is the {above} from {aboveMaker}, and that one earns its ticket.',
  ],
  [
    betterCheaper,
    '{AboveMaker} asks {abovePrice} for the {above}, which suits {who} better. We drew an arrow.',
  ],
  [
    betterCheaper,
    'The {above} costs {aboveGap} less and does more for {who}. That is most of what we have to say.',
  ],
  [
    betterCheaper,
    'Two steps along the same shelf stands the {above}. It is the better phone, and {aboveGap} cheaper.',
  ],
  [betterSame, 'The {above} from {aboveMaker} costs about the same, and {who} get more for it.'],
  [
    (s) => worseDearer(s) && well(s),
    '{BelowMaker} asks {belowPrice} for the {below}, and gets away with it, and it is the lesser phone.',
  ],
  [
    (s) => worseDearer(s) && well(s),
    'The {below} costs {belowGap} more and does less. Somebody buys it every day.',
  ],
  [
    (s) => worseCheaper(s) && well(s),
    'You could save {belowGap} with the {below} from {belowMaker}, and you would find out where it went.',
  ],
  [
    (s) => worseCheaper(s) && well(s),
    'The {below} is {belowPrice}. The {belowGap} between them are well spent.',
  ],
  [
    (s) => worseCheaper(s) && s.by >= 5,
    '{BelowMaker} asks {belowPrice} for the {below}. It is a plainer phone, and a plainer bill.',
  ],
  [
    (s) => worseCheaper(s) && s.by >= 13,
    'The {below} costs {belowGap} less. It is not as good. It is not {belowGap} worse either.',
  ],
  [
    (s) => worseSame(s) && well(s),
    'The {below} from {belowMaker} costs about the same and gives {who} less.',
  ],
  [
    (s) => alone(s) && well(s) && s.parts.fit >= 2,
    'Nothing in the shops suits {who} better, at any price.',
  ],
  [
    (s) => alone(s) && badly(s) && s.parts.fit >= 2,
    'Nothing in the shops suits {who} better, and the ticket knows it.',
  ],
];

const dearForThem = ({ product, purse }: Story) => product.price > purse[1];
const cheapForThem = ({ product, purse }: Story) => product.price < purse[0];

/** What these buyers usually have to spend. */
export const purses: Bank = [
  [
    (s) => dearForThem(s) && s.by >= 0,
    '{Who} seldom spend more than {high} on a phone. We would let them know.',
  ],
  [
    (s) => cheapForThem(s) && well(s),
    '{Who} usually start at {low}. They will have something left for the bus.',
  ],
  [
    (s) => !dearForThem(s) && !cheapForThem(s) && well(s),
    '{Who} pay between {low} and {high}, and this sits where it should.',
  ],
];

export const verdicts: Record<Asking, Bank> = {
  less: [
    'Buy it before somebody tells them.',
    'What it does for the books of {maker} is not our affair.',
    'We bought one each, which is not like us.',
    'If it stays at that price, we shall have to find another subject.',
    'We hope that {maker} has thought about this, and we hope that it does not think again.',
  ],
  fair: [
    'Pay it and sleep well.',
    'There is nothing here for us to do. We went to lunch.',
    'That is three points out of three, and we do not give those away.',
    'If the phone suits you, the price will not stop you.',
    'Whether you need a phone is another sum.',
  ],
  dear: [
    'Ask politely, and take the case and the cable home as well.',
    [
      (s) => s.gap >= 15 && s.gap <= 90,
      'The difference would buy a dinner. Decide which you would remember.',
    ],
    [(s) => s.gap < 15, 'The difference is a sandwich. We feel strongly about sandwiches.'],
    'We would shrug and pay it, and mention it at Christmas.',
    'Not a scandal, only a habit, and habits grow.',
    'Knock it off, {maker}, and the full three points are yours.',
  ],
  steep: [
    'Wait. Prices tire before you do.',
    'We would put it back on the shelf, gently.',
    'If your firm pays, buy it. If you pay, do not.',
    'The phone is the one that suffers. It did nothing wrong.',
    'There are nicer ways to be poor.',
  ],
  wild: [
    'We gave the pencil a rest and looked out of the window.',
    'Leave it in the shop. It likes it there.',
    'If you have already bought it, tell nobody.',
    'We keep a drawer for tickets like this one, and it is getting full.',
    'There is no way to end this kindly, so we shall end it here.',
  ],
};

const change = ({ last, parts }: Story) => (last ? parts.value - last.parts.value : 0);
export const memories: Bank = [
  [
    (s) => change(s) >= 0.4,
    'We wrote about the price of {last}. This time {maker} has used a sharper pencil.',
  ],
  [(s) => change(s) >= 0.4, '{Last} asked too much. Somebody has had a word.'],
  [
    (s) => change(s) <= -0.4,
    '{Last} was priced by somebody who could add. We wonder where they went.',
  ],
  [(s) => change(s) <= -0.4, 'With {last} we had nothing to complain about. That did not last.'],
  [
    (s) => !!s.last && change(s) === 0 && s.parts.value === 3,
    '{Last} was priced fairly too. It is becoming a habit at {maker}.',
  ],
  [
    (s) => !!s.last && s.parts.value < 2.6 && s.last.parts.value < 2.6,
    '{Last} was no better. {Maker} does not seem to read this column.',
  ],
  [
    (s) => s.nth === 1 && s.by <= 0,
    '{Maker} has never sold a phone before, and gets this right the first time.',
  ],
  [
    (s) => s.nth === 1 && s.by >= 5,
    'For the first phone of a company nobody knows, it is a bold number to write down.',
  ],
];

/** Another phone that has just come into the shops. */
export const news: Bank = [
  [(s) => !!s.rival, '{NewMaker} brought out the {new} {since}, so nobody has to decide today.'],
  [
    (s) => !!s.rival,
    'The {new} from {newMaker} came out {since}. The shops are fuller than they were.',
  ],
];

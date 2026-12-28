import type { Story } from '../story';
import type { Bank } from '../voice';

/** What a price is to somebody who only looks at prices. */
export type Asking = 'less' | 'fair' | 'dear' | 'steep' | 'wild';

/** The very price, and not a little less. */
const exact = (s: Story) => s.gap === 0;
/** A single per cent is not worth a word. */
const felt = (s: Story) => s.by >= 2;

/** The Tally is two bookkeepers with one pencil. They like sums, short sentences and lunch. */
export const headlines: Record<Asking, Bank> = {
  less: [
    '{Gap} under, and we counted twice',
    'Somebody has forgotten to charge',
    'A bargain, if they mean it',
    'Cheaper than it looks',
    'We would not haggle',
    'The till is wrong in your favour',
    'Left on the counter: {gap}',
    'Buy first, ask later',
    'Good for you, dear for {maker}',
  ],
  fair: [
    'The sum comes out',
    [exact, 'Fair, to the dollar'],
    '{Price}, and no argument',
    'Nothing to correct',
    'A price with its papers in order',
    'It costs what it is worth',
    'We put the pencil down',
    'An honest ticket',
    'Paid in full, and rightly',
  ],
  dear: [
    '{Gap} too many',
    'A little proud',
    'Nearly the right price',
    'Rounded up, and up again',
    'Close, but we did count',
    'Ask for a case with it',
    [felt, '{By} for the name'],
    'The last few dollars',
    'Dear, in a small way',
  ],
  steep: [
    'Steep',
    'You are paying for the shop window',
    '{Gap} of good hope',
    'The price has run ahead',
    'We looked for the missing {gap}',
    'Too much, and not by accident',
    'Wait for the sales',
    '{By} over the odds',
    'Somebody has expenses',
  ],
  wild: [
    'We read the ticket again',
    'For that you could have two',
    'Priced for somebody else',
    'A very expensive sum',
    '{Gap} for nothing',
    'No',
    'The decimal point is fine. The price is not',
    'Ask them what they were thinking',
    'This is not a price, it is a wish',
  ],
};

export const openings: Record<Asking, Bank> = {
  less: [
    '{Name} costs {price}. On our sheet it comes to {fair}, and we went over the sheet twice.',
    'Every so often a shop makes a mistake in your favour. {Name} is on sale for {price}, and it is worth {fair}.',
    'We make it {fair}. {Maker} asks {price}. If anybody there reads this, please do not write in.',
    '{Price} buys you {fair} of telephone. That is how sums ought to go.',
    'Our pencil says {fair} and the ticket says {price}. For once we hope that the pencil is right.',
    'Good news is rare on this page. {Name} is {gap} cheaper than it has any need to be.',
    'Somebody at {maker} is generous, or cannot count. {Name} is worth {fair} and costs {price}.',
    'We do not often say this in print, but {price} is too little for {name}.',
    'Most tickets make us reach for the red ink. This one, at {price}, is {gap} on the right side.',
  ],
  fair: [
    '{Name} costs {price}. It is worth {fair}. We could stop here, but they pay us by the page.',
    'We put {name} on one side of the scales and {price} on the other, and nothing moved.',
    '{Price} is what {name} should cost, and it is what {name} does cost. You would be surprised how seldom that happens.',
    'There is a fair price for every phone, and somebody at {maker} has found this one.',
    'We went through the bill for {name} line by line and found nobody’s holiday in it.',
    [exact, 'The ticket says {price}. So did we, before we turned the ticket over.'],
    [exact, 'Nobody has been robbed. {Name} asks {price} and gives you {price} of phone.'],
    'We tried to be shocked by {price}. We could not manage it.',
    '{Maker} has done its homework: {price} for {name}, and every dollar of it can be found in the phone.',
  ],
  dear: [
    '{Name} costs {price}. We get to {fair}, and we were in a good mood.',
    '{Fair} would be fair. {Maker} asks {gap} more, as people do who hope that nobody counts.',
    'There is a good price for {name}, and it is {gap} lower than this one.',
    [
      felt,
      'It is not robbery. It is {by}, which is more like somebody helping themselves to your chips.',
    ],
    'We added {name} up three times and always ended at {fair}. The shop ended at {price}.',
    '{Price} is a little proud. {Fair} is what the phone is worth, and what your neighbour will tell you that it is worth.',
    'Somewhere between the factory and the shop, {name} has put on {gap}.',
    'You could buy {name} for {price} and be content. You would be more content at {fair}.',
    [felt, '{By} above a fair price is a small sin. We are paid to notice small sins.'],
  ],
  steep: [
    '{Name} is worth {fair}. It costs {price}. We looked for the rest in the box.',
    'We have nothing against {name}. We have {gap} against the ticket.',
    'At {fair} we would have had something nice to say. At {price} we have a question.',
    '{Maker} has added {by} to a fair price, and we should like to know what for.',
    'The first {fair} buys you a phone. The other {gap} buys {maker} something, and we are not told what.',
    'You pay {price} at the counter and own {fair} by the time you reach the door.',
    'A price can be ambitious. This one, at {price}, has moved out and rented a flat.',
    'We were asked not to use the word greedy in this column. {Name} costs {gap} too much.',
    'There are {gap} in this price that nobody could account for. We asked.',
  ],
  wild: [
    '{Name} costs {price}. It is worth {fair}. We have checked the typing.',
    'We thought that the shop had put the wrong ticket on it. The shop thought so too, and rang up. {Price} is right.',
    'For {price} we expected somebody to carry it home for us. A fair price is {fair}.',
    'Our sums say {fair}. We showed them to an uncle who sells carpets, and he said {fair} as well. The shop says {price}.',
    'The best way to save {gap} this year is to walk past {name}.',
    '{Price} for a phone that is worth {fair} is not a price. It is a dare.',
    'We had a page ready about the value of {name}. At {price} there is none, so here is some white space.',
    '{Maker} wants {price}. We want a house by the sea. {Fair} would be fair.',
    'Nobody has ever paid {by} too much on purpose. {Name} gives you the chance to be the first.',
  ],
};

/** What the time of the year has to do with it. The rest of the page goes by the price as always. */
export const seasons: Bank = [
  [
    (s) => s.month === 12,
    'Somebody will ask for {name} this Christmas. It costs {price}, and it is worth {fair}.',
  ],
  [
    (s) => s.month === 1,
    'The bills of December are in, and on top of them lies {name}, at {price}. We make it {fair}.',
  ],
  [
    (s) => s.month === 7 || s.month === 8,
    'One of us is at the seaside, so the other did this sum alone. {Name} costs {price} and is worth {fair}.',
  ],
  [
    (s) => s.month === 4,
    'April is when we do our own taxes, so we were in the mood. {Name}: {price} asked, {fair} fair.',
  ],
];

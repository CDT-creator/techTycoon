import type { Story } from '../story';
import type { Bank, Banks } from '../voice';

const one = (s: Story) => s.bugs.length === 1;
const several = (s: Story) => s.bugs.length > 1;
const many = (s: Story) => s.bugs.length > 2;
const bad = (s: Story) => (s.bugs[0]?.grave ?? 0) >= 3;
const mild = (s: Story) => s.bugs[0]?.grave === 1;

/** Each bug comes as a whole sentence, so these are the words that go before it. */
export const faults: Bank = [
  [several, 'Day two. {Bug} Day five. {Bug2}'],
  [several, 'The worst of {count}: {bug}'],
  [several, 'We found {count} faults. {Bug} {Bug2}'],
  [several, '{Faults} in all. The one that we shall remember: {bug}'],
  [several, '{Bug} That was Tuesday. {Bug2} That was also Tuesday.'],
  [several, 'Monday to Wednesday: {bug} Thursday to Saturday: {bug2} On Sunday we rested.'],
  [several, 'From the logbook, three in the morning. {Bug} There are {count} entries like it.'],
  [many, 'We shall mention only the best of {count}. {Bug}'],
  [several, 'A visitor asked what was wrong with it. {Bug} He had only asked out of politeness.'],
  [many, 'Two of the {count}, in the order in which we lost our patience. {Bug} {Bug2}'],
  [many, '{Bug} {Bug2} There are more, but the printer needs the page.'],
  [
    (s) => several(s) && bad(s),
    'Top of the list of {count}: {bug} We could make it happen at will.',
  ],
  [
    (s) => several(s) && mild(s),
    'None of the {count} faults is grave. {Bug} One can live with it.',
  ],
  [one, 'One fault in a week, and here it is. {Bug}'],
  [one, 'We found a single fault. {Bug}'],
  [one, 'On the sixth day we had something to write down. {Bug}'],
  [(s) => one(s) && mild(s), '{Bug} That is the whole list, and we were almost sorry to find it.'],
];

const slow = (s: Story) => s.held < 0.9;
const warm = (s: Story) => !slow(s);

export const heat: Bank = [
  [warm, 'It runs warm. After a quarter of an hour of hard work the back shows {skin}.'],
  [warm, 'Put it to work and the back goes to {skin}. You will know when it is thinking.'],
  [
    warm,
    'A phone should not need a saucer. The back of this one reads {skin}, and we put one under it.',
  ],
  [
    (s) => s.skin >= 40,
    '{Skin} is what the thermometer says after a quarter of an hour. Our fingers said it in other words.',
  ],
  [
    (s) => warm(s) && s.skin < 42,
    'We read {skin} at the back. It does no harm, and in January it might be welcome.',
  ],
  [
    warm,
    'It keeps {held} of its speed when it is worked hard, and pays for that in warmth: {skin}.',
  ],
  [slow, 'Worked hard, it warms up to {skin} and slows down to {held} of its speed.'],
  [
    slow,
    'It is fast for five minutes. Then it is {skin} at the back, and {held} as fast as it was.',
  ],
  [
    slow,
    'Heat is the matter here. At {skin} it takes its foot off, and holds {held} of what it promised.',
  ],
  [
    (s) => s.skin >= 43,
    'The back reached {skin}. We fetched the kitchen thermometer, to be sure, and then the oven gloves.',
  ],
];

export const factory: Bank = [
  'It came out of its box with a fault of the factory: {fault}. Somebody saw that before us, and sent it out.',
  'The factory let something through: {fault}. We bought a second one, and it had the same.',
  'Before we had done anything to it, there it was: {fault}. That is not wear. That is haste.',
  'The first line in the log is from the first minute: {fault}.',
];

const held = (s: Story) => !!s.tried?.held;
const broken = (s: Story) => !!s.tried && !s.tried.held;
/** Sometimes the bench tries what is printed on the box. */
export const claims: Bank = [
  [held, 'The box says: {claim}. We did not believe it, and we tried it, and the box is right.'],
  [held, 'We like to check a box. “{Claim}”, says this one, and so do we now.'],
  [broken, 'The box says: {claim}. We came to {result}. We measured twice, because we are polite.'],
  [broken, '“{Claim}”, says the box. {Name} says {result}, and we believe {name}.'],
  [
    broken,
    'We tried what is printed on the box: {claim}. It gave up at {result}. Somebody has printed a wish.',
  ],
];

/** Nothing worth a complaint. */
export const spotless: Bank = [
  'It stays cool, too: {skin} at the back after a quarter of an hour of hard work.',
  'We ran it hard for an hour. The back read {skin}, and it still did everything at {held} of its speed.',
  'No faults, no heat, no story. We are sorry to disappoint.',
  'It gave the same answer on the seventh day as on the first.',
];

const tested = (s: Story) => s.rounds >= 2;
const change = ({ last, parts }: Story) => (last ? parts.reliability - last.parts.reliability : 0);

/** Something that speaks for it as well. */
export const inItsFavour: Bank = [
  [(s) => !s.hot, 'It does keep cool. We read {skin} after a quarter of an hour of hard work.'],
  [(s) => !s.hot && s.held >= 0.97, 'Heat is not a problem. It stays as quick as it began.'],
  [
    (s) => tested(s) && s.parts.reliability >= 1.4,
    'This phone has been through a test lab more than once, and one can tell.',
  ],
  [
    (s) => s.rounds >= 3 && s.parts.reliability >= 1.2,
    'Somebody has tested it three times over. We raised our cups.',
  ],
  [
    (s) => s.bugs.length === 0,
    'We found no faults in the software at all, and we were rude to it.',
  ],
];

export const memories: Bank = [
  [(s) => change(s) >= 0.3, 'It is steadier than {last}, which still has a shelf of its own here.'],
  [(s) => change(s) >= 0.3, 'Our last report was on {last}. {Maker} has read it.'],
  [(s) => change(s) <= -0.3, '{Last} gave us less to do. We had begun to hope.'],
  [
    (s) => change(s) <= -0.3,
    'With {last} the logbook stayed thin. We do not know what has happened since.',
  ],
  [
    (s) => !!s.last && Math.abs(change(s)) < 0.15 && s.parts.reliability < 1.4,
    'We could have used the report on {last} and changed the name.',
  ],
  [
    (s) => s.nth === 1 && s.parts.reliability >= 1.4,
    'It is the first phone {maker} has ever built. One would not know.',
  ],
  [
    (s) => s.nth === 1 && s.parts.reliability < 1.2,
    '{Maker} has not built a phone before. Now it knows what they are like.',
  ],
];

const harmless = (s: Story) => !s.fault && !bad(s);

export const verdicts: Banks = {
  top: [
    'Hand it to a child, a builder or a head of department.',
    'If it ever breaks, we would like to be told.',
    'We gave it back clean. It is the least we could do.',
    'It will be dull company for years.',
  ],
  good: [
    [harmless, 'We would trust it with an alarm clock and a train to catch.'],
    [harmless, 'Nothing here should stop you.'],
    'Keep the receipt out of habit, not out of fear.',
    'It goes on the shelf by the door, where we keep the ones we use.',
  ],
  fair: [
    'Give it a week before you throw the old one away.',
    'It is not broken. It is unfinished, which is harder to complain about in a shop.',
    'Keep the box, and the receipt in it.',
    'We would use it. We would not rely on it on a Sunday.',
    'Two more weeks in a test lab would have cost less than this page.',
  ],
  weak: [
    'You will learn where the off switch is.',
    'We would let somebody else go first.',
    'The people at the counter will get to know you.',
    'We cannot recommend it, and we did try.',
    'Buy it if you are good with a screwdriver, and better with patience.',
  ],
  poor: [
    'It is back in its box, and the box is on the floor.',
    'We have switched it off. It was the kindest thing to do.',
    'If you have one, you know all this.',
    'The shop has a door for this, marked Returns.',
    'We would like our week back.',
  ],
};

import type { Story } from '../story';
import type { Bank, Banks } from '../voice';

const some = (s: Story) => s.bugs.length > 0;
/** What is printed on the box was tried, and did not hold. */
const honest = (s: Story) => s.tried?.held !== false;
const none = (s: Story) => !some(s) && !s.fault;
const several = (s: Story) => s.bugs.length > 1;
const harmless = (s: Story) => !s.fault && s.bugs.every(({ grave }) => grave < 3);

/** Bench Nine is a workshop with a clock on the wall. It writes down what happened, and when. */
export const headlines: Banks = {
  top: [
    [honest, 'We could not break it'],
    'Still going at midnight',
    'The report is short',
    [honest, 'Nothing fell off'],
    'A dull week on the bench',
    'Back in its box, in one piece',
    'Bored, and glad of it',
    'It outlasted the kettle',
    'Quiet as a clock',
    'We had time to sweep the floor',
  ],
  good: [
    [honest, 'Holds up'],
    'A few notes, no alarm',
    'Sound, with small print',
    [honest, 'It takes a knock'],
    'The bench has seen worse, and often',
    'Mostly uneventful',
    'Passed, with a pencil mark',
    [honest, 'We would lend it to a builder'],
    'Good marks from a hard bench',
    'We have closed the logbook, gently',
    'Better than the weather this week',
  ],
  fair: [
    [several, '{Faults} and a cup of tea'],
    'It works, most of the week',
    'Bring some patience',
    'Not finished, only released',
    'A page and a half of notes',
    'Fine, until about Wednesday',
    [several, 'We found {count}. You will find the rest'],
    'One more month would have helped',
    'Holds together, with remarks',
  ],
  weak: [
    'It left the factory too soon',
    [several, '{Count} things to tell you'],
    'We ran out of labels',
    'The report is long',
    'Buyers are not testers',
    'It is not you, it is the phone',
    'A trying week',
    'Switched off, switched on, repeat',
    'The bench is not amused',
  ],
  poor: [
    'We stopped writing on Thursday',
    [several, '{Faults}, and we were not looking hard'],
    'This is a sketch of a phone',
    'It went back twice',
    'Do not lend it to anybody you like',
    'Who signed this off?',
    'The bin has a slot this size',
    'Ask for the finished one',
    'A list, not a report',
  ],
};

export const openings: Banks = {
  top: [
    'We tested {name} for seven days and seven nights. The night shift has asked for something harder.',
    [none, 'Faults found in {name}: none. We looked under the battery as well.'],
    'The logbook for {name} has eleven blank pages. We have framed one.',
    'We dropped it, froze it, woke it at three and rang it from the cellar. {Name} answered.',
    'A phone that works is not news. A phone that works as well as {name} should be.',
    '{Name} came to the bench on Monday and left it on Sunday, and in between it did what it was told.',
    [
      harmless,
      'There is a chair here for whoever finds the first serious fault in {name}. Nobody has sat on it.',
    ],
    'We have a drawer of phones that failed. {Name} would not know anybody in it.',
    '{Maker} has tested {name} before we did. It is odd how rarely that happens.',
  ],
  good: [
    '{Name} did well on the bench. It did not do perfectly, or we would be out of work.',
    'Seven days, two technicians, one {name}. All three of us are still speaking.',
    'The notes on {name} fit on one page, and it is a small page.',
    '{Name} was dropped, frozen, rained on and rung at three in the morning. It took most of that well.',
    'We went looking for trouble with {name} and found a little, in the usual places.',
    '{Name} is put together by people who have met a customer.',
    [harmless, 'On this bench “nothing serious” is high praise. {Name}: nothing serious.'],
    'Six of the seven days with {name} were quiet. We used them to repair the coffee machine.',
    'You can rely on {name}, within reason, and we have written the reason down.',
  ],
  fair: [
    '{Name} passes. It passes the way some of us passed our driving test.',
    'On Monday {name} looked finished. By Friday we had questions.',
    '{Name} is reliable on most days, and will not tell you which.',
    [some, 'We counted {faults} in {name} in seven days. We were not trying to be unkind.'],
    'There is a solid phone in {name}, and one more month in the workshop would have found it.',
    'The bench has a word for phones like {name}. The word is “nearly”.',
    '{Name} was tested. We would like to know when they stopped.',
    'We filled in the form for {name}, and then we asked for the second form.',
    '{Name} works. We say so now, because the next lines may give another impression.',
  ],
  weak: [
    [several, '{Faults} in seven days. {Name} kept us busy, and we had plans.'],
    '{Name} came to us from the shop. We had the feeling that we were the first to switch it on.',
    'The first day with {name} gave us a note, the second a list, and the third a second pen.',
    'A phone should be tested before it is sold, and not by whoever has bought it. {Name} is going the other way round.',
    '{Name} has good days. We were there for the others.',
    'Somebody was in a hurry with {name}, and it was not us.',
    'We have learnt to restart {name} with one hand while the other holds the logbook.',
    'We were promised a phone. {Name} is a phone and a hobby.',
    'The night shift does not swear in the logbook. With {name} it left some gaps.',
  ],
  poor: [
    'We test phones until they break. With {name} there was no need to do anything.',
    [several, 'The list for {name} has {count} lines and a cover. Here is the beginning.'],
    '{Name} spent more of the week being restarted than being used.',
    'We rang {maker} about {name}. We would have used {name} for the call, but it was one of those hours.',
    'The bench is made of oak and has seen a great deal. It has now seen {name}.',
    'We asked for a second {name}, in case the first was ill. They are related.',
    'A test takes seven days. With {name} we knew by the second, and stayed for the company.',
    'Nobody here wants to take {name} home, and we once took home a phone that had been in a pond.',
    '{Name} should not be on sale. That is the short report. The long one follows.',
  ],
};

/** The workshop has no heating to speak of, and no blinds. */
export const seasons: Bank = [
  [
    (s) => s.month === 12 || s.month <= 2,
    'The workshop is cold in {month}, so we had no trouble freezing {name}. The rest took seven days.',
  ],
  [
    (s) => s.month >= 6 && s.month <= 8,
    'It is warm in the workshop in {month}, which is hard on a phone, and {name} was given no choice.',
  ],
  [
    (s) => s.month >= 9 && s.month <= 11,
    'The rain is back, and so are we. {Name} was the first thing on the bench this {month}.',
  ],
];

/** Kept for a phone that works, and gets hot over it. */
export const warm: { headlines: Bank; openings: Bank } = {
  headlines: [
    'Well made, and hot about it',
    'Bring a glove',
    'It needs a breeze',
    'Fine, until it is busy',
    'Sound, with a temperature',
    'A phone and a hand warmer',
    'Best in winter',
    'Works hard, and shows it',
    'Open a window',
  ],
  openings: [
    '{Name} has one habit, and we could feel it through a glove.',
    'We have no quarrel with the way {name} works. We have one with how warm it gets while it does.',
    'There is little wrong with {name} that an open window would not cure.',
    'The software of {name} kept its word. The rest of the phone got hot about it.',
    'We put {name} down beside the radiator, and then we were not sure which one to pick up.',
    '{Name} does nearly everything right, and you can feel the effort.',
    'If {name} were a person, we would tell it to sit down for a minute.',
    '{Name} works, and it warms the hands. We had asked for one of the two.',
    'We are not angry with {name}. {Name} is a little heated.',
  ],
};

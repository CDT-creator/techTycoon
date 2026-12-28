import type { Story } from '../story';
import type { Bank, Banks } from '../voice';

export const verdicts: Banks = {
  top: [
    'Buy it, and take the case back to the shop.',
    'We are not giving ours back, and we have moved the furniture.',
    'It will still look right when nobody remembers what was in it.',
    'Leave it lying about. That is what it is for.',
    'Somebody should put one in a drawer now, for later.',
  ],
  good: [
    'You will like it on the first day and on the hundredth.',
    'With a little more courage it would have been the cover.',
    'It makes the phones round it look as if they had slept in their clothes.',
    'We would be seen with it.',
    'Next time, please, one risk more.',
  ],
  fair: [
    'It could do with one good argument.',
    'Our advice is to buy it and choose the curtains instead.',
    'It is a phone for people who read the menu and then order the soup.',
    'There is room above this. There is also room below.',
    'The hand likes it. The eye goes on to the next thing.',
  ],
  weak: [
    'Put it in a case, and let the case have the personality.',
    'We have forgotten it already, and it is still on the desk.',
    'Somebody should have said something, about halfway through.',
    'It is not ugly. Ugly would have been a start.',
    'There is still time to draw the next one properly.',
  ],
  poor: [
    'We put it back in the box and turned the box to the wall.',
    'It will be easy to improve on.',
    'We have asked for something nicer to look at next week.',
    'The kindest light for it is none.',
    'One day somebody will collect them. One day somebody collects everything.',
  ],
};

const change = ({ last, parts }: Story) => (last ? parts.design - last.parts.design : 0);
export const memories: Bank = [
  [(s) => change(s) >= 0.2, '{Last} was made. This was designed.'],
  [(s) => change(s) >= 0.2, 'Whoever drew {last} has been given either a rest or a rise.'],
  [(s) => change(s) <= -0.2, '{Last} had more to say, and said it better.'],
  [(s) => change(s) <= -0.2, 'We still have {last} on the shelf. We shall leave it there.'],
  [
    (s) => !!s.last && Math.abs(change(s)) < 0.05 && s.nth > 1,
    'You can see that it is a brother of {last}. The parents have not changed their minds about anything.',
  ],
  [
    (s) => s.nth === 1 && s.parts.design >= 0.6,
    'It is the first thing {maker} has ever made. We hope that nobody tells them how it is usually done.',
  ],
  [
    (s) => s.nth === 1 && s.parts.design < 0.6,
    'A company draws its first phone only once. {Maker} has now drawn its first phone.',
  ],
];

import type { Topic } from '../../types';
import type { Story } from '../story';
import type { Bank } from '../voice';

const named = (s: Story) => s.named;
const mixed = (s: Story) => !s.named;
const look = (s: Story) => s.facts.back.look;
const wood = (s: Story) => look(s) === 'wood';
const metal = (s: Story) => look(s) === 'metal';
const plastic = (s: Story) => look(s) === 'plastic';
const drawn = (s: Story) => s.design.back.pattern !== 'solid';

/** What stood out for good, by what it is about. */
export const liked: Partial<Record<Topic, Bank>> = {
  colour: [
    [named, '{Colour} was the right choice, and a harder one than it looks.'],
    [named, 'We would like to shake hands with whoever chose the {colour}.'],
    [mixed, 'The colour was mixed by somebody who looked at it by daylight.'],
    'The colour suits the shape, and it will suit the people who buy it.',
    'It wears its colour well. {Who} will not have to explain it to anybody.',
  ],
  twoColours: [
    'Frame and back are two colours that were chosen for each other, and they know it.',
    'The two colours meet in one clean line, and that line does half of the work.',
    'Two colours are easy to get wrong. These two could be married.',
  ],
  pattern: [
    [drawn, 'There is a pattern on the back, and for once it is not there to hide anything.'],
    [drawn, 'The pattern on the back is worth turning the phone over for.'],
    [drawn, 'Somebody drew that pattern line by line, and it repays a second look.'],
  ],
  back: [
    'The {back} on the back is the reason to pick it up, and to go on holding it.',
    [wood, 'No two of these backs are alike, and yours will be the good one.'],
    [
      metal,
      'The {back} is cold for a second and then takes on your own warmth. We did that for an hour.',
    ],
    'We have a weakness for {back}, and {maker} has found it out.',
    'The back is what you will remember. {Back}, and nothing on it that does not belong.',
  ],
  slim: [
    'At {thick} it slips under a newspaper.',
    'It is {thick} from front to back, and seen from the edge it is mostly good manners.',
    'It is slim, at {thick}, and does not make a speech about it.',
  ],
  lid: [
    'The lid of the box does what a good book cover does. It flatters a little, and you open it.',
    'On a shelf with twenty others we saw this box first.',
    'The box can be seen from the door of a shop. We went back out to the door to be sure.',
    'Somebody has thought about the lid of the box, which more people will see than the phone.',
    'The box is good enough to stay on the shelf after the phone has left it.',
  ],
  opening: [
    'The box opens slowly, on good paper. You will do it twice.',
    'The unpacking alone takes a minute and a half, and we would not cut a second of it.',
    'Nobody throws a box like that away. It will hold letters, and then buttons.',
  ],
  contents: [
    'Everything you need is in the box, so nobody has to go back to the shop on a Sunday.',
    'What you need is in the box, and nothing in it is an apology.',
    'The box has everything in it that one hopes to find, laid out as if for guests.',
  ],
  new: [
    'There is {fresh} in it, which nobody else can offer today. Ask again in half a year.',
    'It has {fresh}, before anybody else. We like an early riser.',
    'Nobody else sells {fresh}. Being first is a kind of design as well.',
    'It has {fresh}, and on the day we write this no other phone in the shops can say so.',
    [
      (s) => /^a (back|frame)|glass/.test(s.fresh[0] ?? ''),
      'We had not held {fresh} before. Now we have, and the rest looks a little older.',
    ],
    'It is the first with {fresh}. Others will follow, and they will say that they had the idea.',
  ],
  hours: [
    'It also runs longer than anything else in the shop, and lasting is a virtue in an object.',
    'Nothing else on sale goes so long without a plug. We call that elegance.',
  ],
  thinnest: [
    'Nothing in the shops is thinner. At {thick} you begin to look for the rest of it.',
    'It is {thick} thick, the thinnest that money can buy today, and one feels it before one measures it.',
  ],
  pictures: [
    'No other phone in the shops takes better pictures, so for once the pictures of the phone are the lesser ones.',
    'It takes the best pictures of any phone on sale. We tested that on flowers, like everybody else.',
  ],
  screen: [
    'No other screen on sale looks as good, and it was given room to do so.',
    'The screen is the best in the shops. The rest of the phone has the grace to stand back.',
  ],
  quick: [
    'Nothing on sale is quicker. One does not see that, but one can feel it.',
    'It is the quickest phone in the shops, and it does not dress like it, which we count in its favour.',
  ],
};

/** What stood out for ill. */
export const minded: Partial<Record<Topic, Bank>> = {
  colour: [
    [
      named,
      'It comes in {colour}, and it is the wrong colour for {who}. They will not say so. They will simply buy another.',
    ],
    [named, '{Colour} is a good colour for a great many things. This is not one of them.'],
    [mixed, 'The colour is wrong for {who}, and you see the colour before you see anything else.'],
    'The colour was decided last, or by somebody who was in a hurry to be somewhere else.',
    'We tried the colour in daylight, in lamplight and with our eyes shut. The last was the best.',
  ],
  pattern: [
    [drawn, 'The pattern on the back talks all the time. {Who} would like some quiet.'],
    [drawn, 'There is a pattern on the back. Somebody loved it, and it was not the buyer.'],
    [
      drawn,
      'The back is patterned from edge to edge, and it will look dated before it looks worn.',
    ],
  ],
  back: [
    [plastic, 'The back is {back}, and it feels like a toy that has got in among the tools.'],
    'The back is the part you hold, and it is the part where {maker} has saved.',
    'The {back} on the back does the phone no favours. It is the first thing you touch, and the first thing you forgive.',
  ],
  bulky: [
    'At {thick} it is a lump. There is no angle from which it is not.',
    'It is {thick} deep. We thought at first that there was another phone behind it.',
    'At {thick} it lies on a table like something that is waiting to be collected.',
  ],
  contents: [
    'In the box there should be {missing}, and there is not. A good host does not ask the guests to bring the chairs.',
    'We looked in the box for {missing}. We looked under the tray as well.',
    'One opens the box, admires it, and goes out again to buy {missing}.',
  ],
};

/** Nothing about the looks offends, and so nothing is said about them but this. */
export const plain: Bank = [
  'The box opens like any other, and what comes out looks as you had thought it would.',
  'It is first with nothing, and it does not seem to mind.',
  'Nothing in it is new, and nothing in it is a mistake.',
  'It takes no risk anywhere that we could find, and we have good lamps.',
  'We looked for one thing that no other phone has, and we are still looking.',
];
/** For the box, where it wins nothing for the way it opens. */
export const boxes: Bank = [
  'The box opens like any box. A ribbon would have cost less than this sentence.',
  'The box is a box. It holds the phone, and then it holds nothing.',
  'You will not keep the box, and {maker} did not expect you to.',
  [
    (s) => s.design.box.art === 'blank',
    'The lid of the box is blank. In a shop it passes for envelopes.',
  ],
];

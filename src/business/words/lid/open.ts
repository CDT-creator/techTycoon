import type { Story } from '../story';
import type { Bank, Banks } from '../voice';

const named = (s: Story) => s.named;

/** Lid Off is a magazine on thick paper. It has opinions about corners, and it has seen your sofa. */
export const headlines: Banks = {
  top: [
    'Somebody meant this',
    'Leave it on the table, face down',
    'We took the photograph ourselves',
    'Drawn by a person, for people',
    'The cover of this issue',
    'It has a side for every light',
    'Good from behind, too',
    'An object, at last',
    'Do not put it in a case',
  ],
  good: [
    'A good eye was here',
    'Well dressed, nearly formal',
    'Worth turning over',
    'It knows what it wants to be',
    'Handsome, with a reason',
    [named, 'In {colour}, and right to be'],
    'More care than usual',
    'The corners have been thought about',
    'You would notice it on a tram',
  ],
  fair: [
    'Pleasant, like a waiting room',
    'It will not start a conversation',
    'Clean hands, no fingerprints',
    'Somebody stopped at the second sketch',
    'Neat, and that is all',
    'A tidy piece of work',
    'Well behaved',
    'Nothing wrong, nothing much',
    'It wears its good shoes and stays at home',
  ],
  weak: [
    'Nobody drew this',
    'A phone in the shape of a phone',
    'It came with the building',
    'We looked for the idea',
    'Forgotten while you hold it',
    'Made by a meeting',
    'The box said more',
    'Dressed by its mother',
    'It is hiding, and well',
  ],
  poor: [
    'Put the lid back on',
    'Please, a case',
    'An accident with corners',
    'We have seen better soap',
    'We turned the lights down',
    'Beauty is elsewhere',
    'Face up, so that you need not see the back',
    'Designed on a Friday',
    'It will look worse tomorrow',
  ],
};

export const openings: Banks = {
  top: [
    'Put {name} on a table and watch who picks it up. Everybody does.',
    'You can tell that somebody at {maker} went home late because of a corner. {Name} is the result.',
    '{Name} was drawn before it was built. That sounds like little, and it is nearly everything.',
    'We passed {name} round the office. It took four hours to come back.',
    'Most phones are made of decisions that nobody wanted to take. Every one in {name} was taken by a person.',
    'There are phones you hide in a case, and phones you buy a jacket for. {Name} is why we own a new jacket.',
    'We laid {name} beside the good scissors and the fountain pen. It belongs there.',
    'We have opened hundreds of boxes on this desk. With {name} the whole room went quiet.',
    'It is rare that we would like to have thought of something ourselves. {Name} is irritating in that way.',
  ],
  good: [
    'Somebody at {maker} cares how things look, and {name} is the proof.',
    '{Name} walks into a room well. It does not need to be introduced.',
    'You can like {name} from across a street, and still like it from the length of an arm.',
    'We turned {name} over a good many times, which is more than we do for most of our friends.',
    '{Name} has a face, a back and an opinion. Many phones make do with the first.',
    'Not every line of {name} is right, but every line of it was drawn on purpose.',
    'A handsome thing, {name}, and it does not go on about it.',
    'We asked for a second photograph of {name}, because the first was a pleasure.',
    'There is an idea in {name}, and it goes all the way round the corner.',
  ],
  fair: [
    '{Name} is dressed for the office. It is clean, it is pressed, and you will not remember it by Thursday.',
    '{Name} looks like a phone, in the way that a chair in a bank looks like a chair.',
    'There is nothing wrong with the look of {name}. We wrote that down, and then we looked at it for a while.',
    '{Name} has good bones and has not decided what to wear.',
    'If you left {name} on a train, you would have to describe it, and you would say: it was a phone.',
    'We like {name} well enough. So does everybody, and that is the trouble with it.',
    'One half of {name} was designed. The other half was agreed upon.',
    '{Maker} has made something decent and has been careful not to go further.',
    '{Name} would pass any inspection and win no prizes, and somebody at {maker} was content with that.',
  ],
  weak: [
    '{Name} is what is left when nobody in the room wants to be blamed.',
    'We put {name} down beside our coffee and could not find it again.',
    'It is hard to dislike {name}. It is hard to do anything with {name}.',
    'Somebody must have drawn {name}. We should like to see the pencil.',
    '{Name} has the charm of a spare part.',
    'There is a kind of thing one buys by asking for “the normal one”. {Name} is the normal one.',
    'The best view of {name} is from the front, with the screen on, thinking of something else.',
    '{Maker} has made {name} the way one fills in a form.',
    'We held {name} up to the light, and the light was the better part.',
  ],
  poor: [
    'We opened {name} on a Monday, and it did not help.',
    '{Name} came out of its box, and somebody asked where the phone was.',
    'We are told that taste cannot be argued with. {Name} would lose the argument all the same.',
    'Somewhere there is a table that {name} would improve. It is a very bad table.',
    'We have shown {name} to nobody. One has a reputation.',
    'There is no good side to {name}, and we went round it twice.',
    'A phone is the thing you look at most in the world. {Name} asks a great deal of you.',
    '{Maker} has given {name} everything but a second look.',
    'If things resemble the people who make them, we wish {maker} a speedy recovery.',
  ],
};

/** The office of Lid Off has large windows, and looks at things by daylight. */
export const seasons: Bank = [
  [
    (s) => s.month >= 11 || s.month <= 2,
    'There is little light in {month}, and we carried {name} from window to window for what there was.',
  ],
  [
    (s) => s.month >= 6 && s.month <= 8,
    'In {month} the light is kind to everything. We waited for a cloud before we looked at {name}.',
  ],
  [
    (s) => s.month >= 3 && s.month <= 5,
    'It is spring, and everybody shows something new. {Maker} shows {name}.',
  ],
];

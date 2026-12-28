import type { ScoreId } from '../../../design/engineering';
import type { Story } from '../story';
import type { Bank, Banks } from '../voice';

/** What it does better than it was asked to. */
export const praise: Record<ScoreId, Bank> = {
  camera: [
    'The pictures are the best part. I sent some to people who had not asked.',
    'The camera is better than it has to be, and I have never taken so many pictures of bread.',
    'The camera takes the kind of picture you keep.',
    'The pictures came out as I remember the day, only with better light.',
  ],
  battery: [
    'The battery outlasted me on most evenings.',
    'I charged it when I remembered to, and it never minded.',
    'The battery is good for {hours}. I stopped thinking about plugs, and it was like a small holiday.',
    'On Friday night the battery had more left in it than I had.',
  ],
  speed: [
    'It opens things before I have quite finished asking.',
    'The {chip} is quick, and never makes a fuss about it.',
    'Nothing I did all week made the {chip} stop to think.',
    'It keeps up. I tried to be faster than the {chip}, and I am not.',
  ],
  screen: [
    'The screen is a pleasure, and I read more on it than I meant to.',
    'I read half a novel on the screen without once thinking about the screen.',
    'Maps, letters, photographs: everything looks better on this screen than it did elsewhere.',
    'People leaned over to look at the screen, and I let them.',
  ],
  build: [
    'It feels like something that was made, and not only put together.',
    'It shared a pocket with my keys all week, and the keys look worse.',
    'Every part of it feels as if somebody had tried it with their eyes shut.',
    'It is as solid as a good door, and shuts about as quietly.',
  ],
  comfort: [
    'It lies in the hand as if it had been there before.',
    'I could do everything with one thumb, on a bus, with a bag.',
    'It disappears in a pocket, and I mean that as a compliment.',
    'It is a pleasure to hold, and I caught myself holding it for no reason.',
  ],
  extras: [
    'It is full of small thoughtful things, and I found a new one every other day.',
    'Somebody has thought about the little things, all of them.',
    'There was always one more thing it could do, and none of them got in the way.',
    'The small conveniences add up. By Sunday I had stopped carrying two other things.',
  ],
};

export const advice: Banks = {
  top: [
    'Buy it, and get on with your life.',
    'It goes back on Monday, if they can find me.',
    'Nobody has paid me to say this, though I would have taken the money.',
    'The old phone can have the drawer.',
    'If you know anybody among {who}, cut this page out for them.',
    'I will be hard to please next week.',
  ],
  good: [
    'I would buy it, and I would not look back more than once.',
    'It is an easy phone to recommend, and I do not say that at every party.',
    'My old phone is getting worried.',
    'It is worth its pocket.',
    '{Who} could do a great deal worse, and many will.',
    'I handed it back a day late, which is my way of clapping.',
  ],
  fair: [
    'It will do, and now and then it will do nicely.',
    'Try it in a shop first, for longer than the shop would like.',
    'There is a better phone in it, and perhaps it is the next one.',
    'I would lend it to a friend. I am not sure that I would give it to one.',
    'You will not regret it, and you will not write home about it.',
    'If that one thing does not trouble you, the rest will not either.',
  ],
  weak: [
    'I would wait for the next one.',
    'I gave it back a day early and said that it was the traffic.',
    'If somebody gives you one, be nice about it. Then swap it.',
    '{Maker} can do better, and I hope that it is cross with itself.',
    'Borrow one before you buy one. An afternoon is enough.',
    'I am glad that I tried it, in the way one is glad to have tried the ferry.',
  ],
  poor: [
    'It comes with a receipt. Keep that.',
    'I walked it back to the office myself. The walk did me good.',
    'Spend the money on a long lunch and some stamps.',
    'I would not take it as a present, and I like presents.',
    '{Maker} will have to explain this one, and I would like to be there.',
    'The best I can say is that the week is only seven days long.',
  ],
};

/** The phone in the shops that somebody could take instead. */
export const rivals: Bank = [
  [
    (s) => dearer(s) && s.parts.fit < 3,
    'If you want more, {aboveMaker} sells the {above}, for {aboveGap} on top.',
  ],
  [
    (s) => cheaper(s),
    'The {above} from {aboveMaker} does this better, and it costs {aboveGap} less. I checked twice.',
  ],
  [
    (s) => dearer(s) && s.parts.fit < 2.7,
    'I had the {above} last month, and I did think of it once or twice.',
  ],
  [
    (s) => !!s.below && s.parts.fit >= 2,
    'I would still take it over the {below} from {belowMaker}.',
  ],
  [
    (s) => !s.above && s.parts.fit >= 2.5,
    'Nothing else in the shops suits {who} better, and I have carried most of it.',
  ],
];
const dearer = ({ above, product }: Story) => !!above && above.price - product.price >= 5;
const cheaper = ({ above, product }: Story) => !!above && product.price - above.price >= 5;

const change = ({ last, parts }: Story) => (last ? parts.fit - last.parts.fit : 0);
/** What this page said about the phone before, and about a company that is new to it. */
export const memories: Bank = [
  [(s) => change(s) >= 0.4, 'After {last} this is a different conversation.'],
  [
    (s) => change(s) >= 0.4,
    'I was not kind to {last} here. {Maker} seems to have read it to the end.',
  ],
  [
    (s) => !!s.last && Math.abs(change(s)) <= 0.1 && s.parts.fit < 3,
    'I said much the same about {last}, and here we are again, the two of us.',
  ],
  [(s) => change(s) <= -0.4, 'I miss {last}, and I never thought that I would write that.'],
  [(s) => change(s) <= -0.4, '{Last} was better at this. I went back to it and checked.'],
  [
    (s) => s.nth === 1 && s.parts.fit >= 2.7,
    'I had never heard of {maker}. I expect to hear of it again.',
  ],
  [
    (s) => s.nth === 1 && s.parts.fit >= 1.5 && s.parts.fit < 2.7,
    'It is the first phone from {maker}. I have carried far worse second ones.',
  ],
  [
    (s) => s.nth === 1 && s.parts.fit < 1.5,
    '{Maker} is new at this, and you can tell by lunchtime.',
  ],
];

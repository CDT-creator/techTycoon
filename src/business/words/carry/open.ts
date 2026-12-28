import type { Story } from '../story';
import type { Bank, Banks } from '../voice';

/** Nothing is so far short that the week had anything to say about it. */
const smooth = (s: Story) => s.weak.short <= 8 || s.weak.effect > -0.1;

/** Daily Carry is one person, Ruth Ansty, who lives with a phone for a week and is fair about it. */
export const headlines: Banks = {
  top: [
    'I am keeping it',
    [smooth, 'A week without a complaint'],
    'Worth the pocket',
    'My coat has a favourite',
    'The one I would buy',
    'You will forget you have it',
    'Made for Mondays',
    'My old phone knows',
    'Seven good days',
    [smooth, 'Nothing to add'],
    '{Name}, and why I am late with this',
  ],
  good: [
    'Easy to live with',
    'The coat approves',
    'A good week, on the whole',
    'Better company than most',
    'I would have it back',
    'Hardly any trouble',
    'Good, and not loud about it',
    'Six good days out of seven',
    'Come in, it can stay',
  ],
  fair: [
    'Polite company',
    'Most of the way there',
    'Nearly the right phone',
    'Good bones, one sore point',
    'Better on some days than others',
    'Good on Monday, tired by Friday',
    'It means well',
    'Liked, with notes in the margin',
    'Close, and in the other pocket',
  ],
  weak: [
    'I kept the other one charged',
    'Wednesday took its time',
    'Not quite for anybody',
    'An acquired taste, not acquired',
    'Missed by nobody',
    'Kind words, few of them',
    'The wrong pocket',
    'It tried, I tried',
    'A phone for somebody else',
  ],
  poor: [
    'It felt like longer',
    'Somebody had to',
    'Goodbye, and no flowers',
    'Returned with thanks',
    'It makes calls',
    'Drawer, second from the top',
    'I went for walks without it',
    'Not in this coat',
    'Thursday was the worst',
  ],
};

export const openings: Banks = {
  top: [
    'I was meant to hand {name} back on Friday. It is Monday, and I have stopped answering the door.',
    [
      smooth,
      'Nothing happened this week. With a phone in your pocket, that is about as good as it gets.',
    ],
    'By Tuesday I had stopped noticing {name}, which is the nicest thing I know how to say about a phone.',
    'My sister borrowed {name} on Saturday to look something up. I would like it back.',
    'I keep a list of small annoyances for this page. After a week with {name} it is nearly blank.',
    '{Maker} seems to have followed {who} about for a month and taken notes.',
    'Most phones ask you to change your habits. {Name} had already learnt mine.',
    'There is a drawer in my kitchen for phones I have finished with. {Name} is not in it.',
    '{Name} came with me to work, to the dentist and to a wedding. Only one of us was any trouble.',
    'I have carried a great many phones for this page, and few have fitted a day as well as {name}.',
  ],
  good: [
    '{Name} settles in quickly. By Wednesday it had a pocket of its own.',
    'This is a phone to live with rather than to show people, and I have nothing against that.',
    'I went a whole week with {name} and never once went back for my old phone.',
    '{Name} does most of what a day asks, and does it without wanting to be thanked.',
    'Good manners are rare in a phone. {Name} has most of them.',
    'I liked {name} on Monday and still liked it on Sunday, which happens less often than you would think.',
    '{Maker} has understood what {who} need from a day. Nearly all of it is here.',
    'If {name} were a colleague, you would sit next to it at lunch.',
    'Around Thursday a phone becomes either part of your life or part of your luggage. {Name} got into my life.',
  ],
  fair: [
    '{Name} is a sound phone with a soft spot, and a week is long enough to find it.',
    'We got along, {name} and I, the way one does with a neighbour.',
    'Some mornings I reached for {name}. Some mornings I looked at it first, and sighed.',
    '{Name} is fine. I have tried all week to write a longer sentence than that.',
    'For five days out of seven {name} was the right phone. It is the other two I want to talk about.',
    'I wanted to like {name} more than I did, and I did like it.',
    'A week with {name} is like a week in a decent hotel. You sleep well, and you know exactly what you would change.',
    '{Name} meets {who} halfway, and then waits there.',
    '{Name} never let me down badly. It did so mildly, and at regular times.',
  ],
  weak: [
    'By Wednesday I was carrying two phones: {name}, and the one I actually used.',
    '{Name} and I had words this week. They were mostly mine.',
    'I gave {name} the whole week, because that is the rule. It was a long one.',
    'Somewhere inside {name} there is a good phone, and it would like to be let out.',
    '{Name} was made for somebody. After seven days I can say that it was not made for {who}.',
    'You can get used to {name}. You can get used to a stone in your shoe as well.',
    'I forgot {name} at home on Thursday. I noticed on Friday.',
    '{Maker} set out to make a phone for {who}, and seems to have met none of them on the way.',
    'The best moment with {name} was taking it out of the box. The week after that went slowly.',
  ],
  poor: [
    'My old phone has been kind enough to take me back. The week with {name} is over.',
    'I carried {name} for seven days, so that you do not have to.',
    'On Monday I put {name} in my pocket. On Tuesday I put it in a drawer. This is about Monday.',
    'I asked a neighbour to hold {name} for a minute. He gave it back after half of one.',
    'There are people for whom {name} is the right phone. They are not {who}, and I would like to meet one.',
    '{Name} makes phone calls. I say so first, because I would like to begin with something kind.',
    'I have been looking for the person {name} was made for. I have asked at both ends of the bus.',
    'If {name} is the answer, nobody has asked {who} the question.',
    'Seven days is the rule on this page. With {name} I counted them.',
  ],
};

/** For any week that was neither splendid nor lost, by the time of the year. */
export const seasons: Bank = [
  [
    (s) => s.month <= 2,
    'It was the coldest week of {month}, and {name} spent it in the inside pocket with me.',
  ],
  [
    (s) => s.month >= 3 && s.month <= 5,
    'It rained on five of the seven days, as it does in {month}, and {name} got to know my coat well.',
  ],
  [
    (s) => s.month >= 6 && s.month <= 8,
    '{Month} has no coat pockets, so {name} and I had to get to know each other better.',
  ],
  [
    (s) => s.month >= 9 && s.month <= 11,
    'Everybody is back at work in {month}. {Name} came along, and sat through the meetings.',
  ],
  [
    (s) => s.month === 12,
    'I carried {name} through the shops in December, which is as hard as a week gets.',
  ],
];

import type { ScoreId } from '../../../design/engineering';
import type { Story } from '../story';
import type { Bank } from '../voice';

const fixed = (s: Story) => /fixed|basic/.test(s.facts.lenses[0]!.name);
const looking = (s: Story) => !fixed(s);
/** Behind what was asked by a good way, or by a little. */
const far = (s: Story) => looking(s) && s.weak.short > 14;
const near = (s: Story) => looking(s) && s.weak.short <= 14;
const goesFlat = (s: Story) => s.facts.days < 5;
/** Well below what people are used to in that year. */
const under = (ours: number, usual: number) => ours < usual * 0.9;
const over = (ours: number, usual: number) => ours > usual * 1.1;

/** What went wrong in the week, for the score that falls furthest short of what was asked. */
export const troubles: Record<ScoreId, Bank> = {
  camera: [
    [
      fixed,
      'The {mp} camera cannot focus, so anything nearer than an arm is fog. I have forty pictures of what may be my cat.',
    ],
    [
      fixed,
      'Hold the {mp} camera close to anything, a menu, a flower, a child, and it gives you a soft idea of it.',
    ],
    [
      fixed,
      'The camera has one distance it likes, about four steps away. Most of my life happens nearer than that.',
    ],
    [
      far,
      'The camera is where it falls short. In a dim room its pictures look like the memory of a dim room.',
    ],
    [near, 'The pictures are decent and no more. I took forty, and kept the one of the dog.'],
    [near, 'The {mp} camera is good company until you lay its pictures beside somebody else’s.'],
    [
      far,
      'It takes a fair picture at noon. After that the {mp} camera and I disagreed about what was in front of us.',
    ],
    [
      (s) => looking(s) && s.first,
      '{Who} look at the camera before anything else, and here it is the weakest thing on the phone.',
    ],
    [
      (s) => looking(s) && s.weak.short > 25,
      'There is a camera on the back, and that is all I can say for it. My birthday pictures could be anybody’s birthday.',
    ],
    [looking, 'The camera let me down at the one moment I needed it, which was a dog in a hat.'],
  ],
  battery: [
    [
      goesFlat,
      'The battery is the trouble. Take it off the charger at seven on a Monday and it goes dark at {flat}.',
    ],
    '{Hours} of real use is not enough. By the last bus I was reading the adverts instead.',
    'The charger came everywhere with me, like a small dog.',
    'The battery taught me where the sockets are in three cafés and one church.',
    'The battery gives up before the day does. I have started to know people by their chargers.',
    [
      (s) => s.first,
      '{Who} ask for a battery that lasts before they ask for anything else. This one runs for {hours}, and that is not it.',
    ],
    'I began to plan my evenings round a plug. The battery is good for {hours}, and evenings are longer than that.',
    [
      (s) => under(s.facts.battery, s.facts.usual.battery),
      'The battery is small, and it behaves like a small battery. At four in the afternoon I turned the screen down and spoke quietly.',
    ],
  ],
  speed: [
    'The {chip} thinks before it acts, and you can watch it think.',
    'Everything opens in the end. I have read most of a paperback in the meantime.',
    'It is slow. Not broken, not ill, only slow, like the lift in an old hotel.',
    'Ask the {chip} for two things at once and it does the one you did not mean.',
    'There is a small pause after every tap, as if it wanted to know whether I was sure.',
    [
      (s) => s.first,
      '{Who} will find the {chip} out within a minute, and they will not be polite about it.',
    ],
    'I pressed things twice all week. The first time counted, it turned out, and so did the second.',
    'The {chip} does what it can. It is not much, and it takes a while.',
  ],
  screen: [
    'The screen lets the rest down. You look at it more than at anything else you own, and you begin to mind.',
    'I kept tilting it to see better. It was not the light. It was the screen.',
    'After a week the {panel} still looks like something behind a window that wants cleaning.',
    [
      (s) => under(s.facts.screen.ppi, s.facts.usual.ppi),
      'With {lines} dots from side to side, small letters have corners. I guessed at some of them.',
    ],
    [
      (s) => under(s.facts.screen.diagonal, s.facts.usual.diagonal),
      'The screen is small for the year. A map shows you the street, and leaves out the town.',
    ],
    [
      (s) => under(s.design.display.brightness, s.facts.usual.brightness),
      'In the sun the screen gives up. I read my messages in the shade of my own hat.',
    ],
    'I stopped showing people pictures on it. The screen makes every holiday look like November.',
  ],
  build: [
    [
      (s) => s.facts.back.look === 'plastic',
      'Put it down on a table and it sounds hollow. People look up.',
    ],
    'The back has already met my keys, and my keys won.',
    'It is made to a price, and your thumb finds the price on the first evening.',
    'I dropped it once, from a sofa. We have not talked about it since.',
    'It feels like less than it is. I kept checking that nothing had come loose.',
    'Whatever on it can pick up a scratch had one by Thursday.',
    [
      (s) => s.design.inside.water === 'none' && s.year >= 2016,
      'It is afraid of water, and I live where it rains.',
    ],
    'It does not feel like something you will still have in two years. The hinge of my glasses inspires more trust.',
  ],
  comfort: [
    [
      (s) => over(s.facts.body.thickness, s.facts.usual.thickness),
      'At {thick} it makes a shape in a pocket, and people ask what you have got in there.',
    ],
    [
      (s) => over(s.facts.weight, s.facts.usual.weight),
      'It weighs {weight}, and one side of my jacket now hangs lower than the other.',
    ],
    [
      (s) => s.facts.body.width > 70,
      'My thumb reaches two thirds of the way across. The rest is for people with other hands.',
    ],
    'It never quite lies right in the hand. I changed hands all week, like somebody carrying a suitcase.',
    'It is not a comfortable thing to hold. I noticed myself putting it down.',
    'There is an edge that finds the same place in your palm every time. By Sunday I could have drawn it.',
    'It is an awkward shape to live with. I held it like a sandwich, and then like a letter, and neither was right.',
  ],
  extras: [
    'What it leaves out is the trouble. Nothing large is missing, only all the small things that you notice on a Tuesday.',
    'It does the basics and stops there. My friends’ phones do two or three things that this one has not heard of.',
    'The small comforts are missing. One by one I did without them, and by Sunday I had a list.',
    [
      (s) => s.facts.support < s.facts.usual.support,
      '{Maker} promises to look after it for {support}. I have umbrellas that I expect more of.',
    ],
    [
      (s) => s.design.inside.haptics === 'none',
      'It cannot buzz. I missed three calls in a library, very quietly.',
    ],
    'It has few talents beside the obvious ones. I kept looking for a clever little thing, and there was none.',
    'It asks you to bring your own ideas. I had hoped that it would have some.',
  ],
};

/** One thing falls short, but by so little that it is no more than a remark. */
export const remarks: Bank = [
  'My one complaint is {weak}, and it is a small one.',
  'If it has a soft spot, it is {weak}. You would have to go looking.',
  'I would change {weak} a little, and nothing else today.',
  'It loses a little on {weak}, and nowhere else that I could find.',
  'I went looking for trouble and came back with {weak}, which hardly counts.',
  'There is a little less in {weak} than there might be. I noticed on the sixth day.',
];

/** Nothing falls short at all. */
export const spotless: Bank = [
  'I looked for the weak spot all week, and I look for a living.',
  'There is no corner that was cut. I went round with a torch.',
  'Everything {who} ask for is here. I went through the list twice.',
  'I am paid to complain, and this week the money was hard to earn.',
  'I kept waiting for the catch. It must have been delayed.',
];

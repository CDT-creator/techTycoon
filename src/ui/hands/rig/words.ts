import type { RigResult, RigSetting, RigTrial, Side, WeakPlace } from '../../../business';
import type { PhoneDesign } from '../../../design/types';
import { inline } from '../../../design/engineering/words';
import { factsOf } from '../../../design/worked';

const NBSP = '\u00a0';

export const SIDE_NAMES: Record<Side, string> = {
  corner: 'Corner',
  edge: 'Edge',
  face: 'Face',
  back: 'Back',
};

/** What each test asks, how a hand does it, and what the button says for whoever has dialled it instead. */
export const ASKS: Record<RigTrial, { title: string; lead: string; hand: string; go: string }> = {
  drop: {
    title: 'Let it fall',
    lead: 'Onto stone. A corner takes all of the weight at once.',
    hand: 'Lift it with a finger, and let go. A tap turns it round.',
    go: 'Let go',
  },
  water: {
    title: 'Sink it',
    lead: 'It rings when it is out again, or it does not.',
    hand: 'Push it under and hold it there. A minute goes by quickly here.',
    go: 'Sink it',
  },
  bend: {
    title: 'Bend it',
    lead: 'Its ends lie on two rails, and nothing holds its middle.',
    hand: 'Push it down with a thumb, or with both. Listen to it.',
    go: 'Press',
  },
  climate: {
    title: 'Heat and cold',
    lead: 'A room for one phone, with weather of your choice.',
    hand: 'Pull to the right for a summer, to the left for a winter.',
    go: 'Shut the door',
  },
  wear: {
    title: 'Keys and plug',
    lead: 'A finger of rubber that never gets bored.',
    hand: 'Keep your finger on it. The rubber one does the rest.',
    go: 'Start it',
  },
};

type Scene = readonly [from: number, what: string];
/** Minutes, or seconds where there is not one of them. */
export const stay = (minutes: number) =>
  minutes < 2 ? `${Math.round(minutes * 60)}${NBSP}s` : `${Math.floor(minutes)}${NBSP}min`;

/** What an amount is like for somebody who has never measured it. */
const LIKE: Record<'fall' | 'depth' | 'minutes' | 'bend' | 'cold' | 'wear', readonly Scene[]> = {
  fall: [
    [0.3, 'Off a sofa'],
    [0.7, 'Off a table'],
    [1, 'Out of a pocket'],
    [1.4, 'Out of a hand, beside an ear'],
    [1.9, 'Off a shelf'],
    [2.4, 'Off a ladder'],
  ],
  depth: [
    [0.2, 'A sink'],
    [0.6, 'A bath'],
    [1, 'A paddling pool, the deep end'],
    [2, 'A swimming pool'],
    [4, 'Where divers begin'],
  ],
  minutes: [
    [1, 'Fished out at once'],
    [5, 'Until somebody asks where it is'],
    [20, 'As long as it takes to miss it'],
    [45, 'As long as a bath with a good book'],
    [80, 'Until the book is finished'],
  ],
  bend: [
    [10, 'A child of two sits down'],
    [25, 'A tight pocket and a low chair'],
    [45, 'A back pocket, a full one'],
    [75, 'A grown man sits on it'],
    [110, 'He has brought a friend'],
    [150, 'The friend has brought a piano stool'],
  ],
  cold: [
    [-40, 'Verkhoyansk, before breakfast'],
    [-22, 'A night on a mountain'],
    [-12, 'A ski lift in January'],
    [-2, 'A bus stop in winter'],
    [10, 'A cellar'],
    [22, 'A room'],
    [32, 'A beach'],
    [44, 'A window sill in August'],
    [58, 'A car in July'],
    [74, 'The same car, and nobody came back'],
  ],
  wear: [
    [1, 'A year or two of evenings'],
    [4, 'As long as most people keep a phone'],
    [8, 'Longer than anybody keeps one'],
    [16, 'It goes to a grandchild'],
  ],
};
export const like = (what: keyof typeof LIKE, amount: number) =>
  LIKE[what].findLast(([from]) => amount >= from)?.[1] ?? LIKE[what][0]![1];

export const degreesText = (n: number) => `${Math.round(n)}${NBSP}°C`.replace('-', '\u2212');

export const amountOf = (setting: RigSetting): string => {
  switch (setting.test) {
    case 'drop':
      return `${setting.metres.toFixed(1)}${NBSP}m`;
    case 'water':
      return `${setting.minutes}${NBSP}min at ${setting.metres}${NBSP}m`;
    case 'bend':
      return `${setting.kilograms}${NBSP}kg`;
    case 'climate':
      return degreesText(setting.degrees);
    case 'wear':
      return `${(setting.thousands * 1000).toLocaleString('en-GB')} times`;
  }
};

/** The same while it is still growing, and what so much is like. */
export function nowText(setting: RigSetting): { figure: string; like: string } {
  switch (setting.test) {
    case 'drop':
      return { figure: amountOf(setting), like: like('fall', setting.metres) };
    case 'water':
      return {
        figure: stay(setting.minutes),
        like: `${setting.metres.toFixed(1)}${NBSP}m down. ${like('depth', setting.metres)}`,
      };
    case 'bend':
      return {
        figure: `${Math.round(setting.kilograms)}${NBSP}kg`,
        like: like('bend', setting.kilograms),
      };
    case 'climate':
      return { figure: degreesText(setting.degrees), like: like('cold', setting.degrees) };
    case 'wear':
      return {
        figure: (Math.round(setting.thousands * 100) * 10).toLocaleString('en-GB'),
        like: like('wear', setting.thousands),
      };
  }
}

const HELD: Record<RigTrial, string> = {
  drop: 'It bounced, lay there, and rang.',
  water: 'Dry inside. It rang as it came out.',
  bend: 'It sprang back, and lies flat on the table.',
  climate: 'It did not like it, and went on working.',
  wear: 'Everything still clicks.',
};

/** What gave way, in a sentence with a name in it. */
function gave(design: PhoneDesign, place: WeakPlace, setting: RigSetting): string {
  const { test } = setting;
  const f = factsOf(design);
  switch (place) {
    case 'glass':
      return test === 'climate'
        ? 'The film over the screen has gone stiff, and feels no finger any more.'
        : `The front went first: ${f.glass.name}, cracked from the place it was hit.`;
    case 'back':
      return test === 'climate'
        ? `The ${inline(f.back.name)} back has warped.`
        : `The ${inline(f.back.name)} back went first.`;
    case 'frame':
      return `The ${inline(f.frame.name)} frame has taken a dent, and everything beside it stands a little off.`;
    case 'lid':
      return test === 'water'
        ? 'It came in all round the back that clips off.'
        : 'The back sprang off, and the battery with it.';
    case 'port':
      return test === 'water'
        ? 'It came in at the plug.'
        : 'The plug has worn its hole wide, and falls out by itself.';
    case 'socket':
      return 'It came in at the headphone socket.';
    case 'pen':
      return 'It came in where the pen lives.';
    case 'card':
      return 'It came in at the card slot.';
    case 'speaker':
      return 'It came in through the speaker, which gurgled and gave up.';
    case 'screen':
      return 'The picture ran together like ink, because an LCD is a liquid after all.';
    case 'battery':
      return setting.test === 'climate' && setting.degrees > 20
        ? 'The battery gave no more. In the shade it may think again.'
        : 'The battery gave no more. In a warm room it may think again.';
    case 'glue':
      return 'The glue let go, and the back stands open like a book.';
    case 'keys':
      return 'A key stays down. It presses itself now.';
    case 'cover':
      return 'The cover over the camera slides by itself.';
  }
}

/** The verdict, and the figure behind it: once something has given way, one knows how much it takes. */
export function verdict(design: PhoneDesign, setting: RigSetting, result: RigResult) {
  const { test } = setting;
  if (result.held) return { title: `It held ${amountOf(setting)}`, text: HELD[test], limit: '' };
  return {
    title: result.strain > 1.5 ? 'That was too much' : 'Not quite',
    text: gave(design, result.place, setting),
    limit: limitText(setting, result),
  };
}
const ON: Record<Side, string> = {
  corner: 'On a corner',
  edge: 'On an edge',
  face: 'On its face',
  back: 'On its back',
};
function limitText(setting: RigSetting, { limit }: RigResult): string {
  switch (setting.test) {
    case 'drop':
      return `${ON[setting.side]} it takes up to ${limit.toFixed(1)}${NBSP}m.`;
    case 'water':
      return limit * 60 < 5
        ? 'At this depth it did not stay dry for a moment.'
        : `At this depth it stayed dry for ${stay(limit)}.`;
    case 'bend':
      return `It takes up to ${Math.round(limit)}${NBSP}kg.`;
    case 'climate': {
      const degrees = setting.degrees < 20 ? 20 - limit : 20 + limit;
      return `It works ${setting.degrees < 20 ? 'down' : 'up'} to ${degreesText(degrees)}.`;
    }
    case 'wear':
      return `It was good for ${(limit * 1000).toLocaleString('en-GB')} times.`;
  }
}

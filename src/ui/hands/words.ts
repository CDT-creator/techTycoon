import type { Facts } from '../../design/engineering';
import { capital, inline, lensName } from '../../design/engineering/words';
import { gigabytes } from '../../design/engineering';
import { newParts } from '../../design/newParts';
import { versionOf } from '../../design/selwick';
import type { PhoneDesign } from '../../design/types';
import { factsOf } from '../../design/worked';
import { choice } from '../../design/engineering/parts';
import type { ObjectId } from '../lab/objects';
import type { TrialId } from '../../business';

const NBSP = '\u00a0';
const count = (n: number) => Math.round(n).toLocaleString('en-GB');

/** What each test of one's own is called, what it looks at, and what the button says that begins it. */
interface TrialWords {
  name: string;
  looks: string;
  go: string;
  picture: ObjectId;
}
export const TRIAL_WORDS: Record<TrialId, TrialWords> = {
  use: {
    name: 'Switch it on',
    looks: 'system and lock',
    go: 'Pull the ribbon',
    picture: 'software',
  },
  game: {
    name: 'Play a game',
    looks: 'chip, heat and edges',
    go: 'Play Buttonhole',
    picture: 'speed',
  },
  measure: {
    name: 'Measure it',
    looks: 'memory and radio',
    go: 'Open the tape measure',
    picture: 'testlab',
  },
  day: {
    name: 'Live a day',
    looks: 'battery and calls',
    go: 'Unplug it at seven',
    picture: 'power',
  },
  camera: {
    name: 'Take pictures',
    looks: 'lenses and flash',
    go: 'Go to the harbour',
    picture: 'optics',
  },
  song: {
    name: 'Play a song',
    looks: 'speakers and socket',
    go: 'Put a song on',
    picture: 'campaign',
  },
  drop: {
    name: 'Let it fall',
    looks: 'what comes loose',
    go: 'Take it to the drop tower',
    picture: 'weight',
  },
  water: { name: 'Sink it', looks: 'the seals', go: 'Fill the tank', picture: 'space' },
  bend: {
    name: 'Bend it',
    looks: 'frame, stray touches',
    go: 'Lay it on the rails',
    picture: 'thickness',
  },
  climate: {
    name: 'Heat and cold',
    looks: 'screen and glue',
    go: 'Open the climate chamber',
    picture: 'heat',
  },
  wear: {
    name: 'Keys and plug',
    looks: 'keys and sockets',
    go: 'Start the finger',
    picture: 'features',
  },
};

/** On the card of a test: how much can go wrong on its side of this phone. */
export const RISK: Record<1 | 2 | 3, string> = { 1: 'Low risk', 2: 'Some risk', 3: 'High risk' };
/** The same in a sentence, for the test that is chosen. */
export const WORRY: Record<1 | 2 | 3, string> = {
  1: 'Little can go wrong here.',
  2: 'An ordinary risk.',
  3: 'Much can go wrong here.',
};

const UNLOCKS: Record<PhoneDesign['inside']['unlock'], string> = {
  pin: 'a code',
  home: 'a finger on the home button',
  rear: 'a finger on the back',
  side: 'a finger on the power key',
  underScreen: 'a finger on the glass',
  face: 'a face',
  faceAndUnder: 'a face or a finger',
};
const SPEAKERS: Record<PhoneDesign['inside']['speakers'], string> = {
  mono: 'One speaker',
  loud: 'One loud speaker',
  stereo: 'Two speakers',
  quad: 'Four speakers',
};
const RATED: Record<PhoneDesign['inside']['water'], string> = {
  none: 'Nothing in it keeps water out',
  splash: 'Made for splashes',
  ip67: 'Rated IP67: a metre, half an hour',
  ip68: 'Rated IP68: deeper than a metre',
};

/** One fact of this phone that speaks for or against looking at a side of it. The player draws the conclusion. */
export function factFor(trial: TrialId, design: PhoneDesign): string {
  const f: Facts = factsOf(design);
  const { inside, details, front, body, display } = design;
  switch (trial) {
    case 'use':
      return `Selwick ${versionOf(design)}, opened by ${UNLOCKS[inside.unlock]}`;
    case 'game':
      return `The ${f.chip.name}, and ${f.heat.skin.toFixed(0)}${NBSP}°C at the back in a long game`;
    case 'measure':
      return `${gigabytes(inside.ram)} of memory, ${gigabytes(inside.storage)} of storage, ${inline(f.modem.name)}`;
    case 'day':
      return `${count(inside.battery)}${NBSP}mAh${inside.charge >= 15 ? `, filled at ${inside.charge}${NBSP}W` : ''}`;
    case 'camera':
      return f.lenses.length > 1
        ? `${f.lenses.length} lenses, led by the ${lensName(f.lenses[0]!)}`
        : `One lens: ${inline(f.lenses[0]!.name)}`;
    case 'song':
      return `${SPEAKERS[inside.speakers]}${details.headphone ? ', and a headphone socket' : ''}`;
    case 'drop':
      return `${capital(inline(f.glass.name))} in front, ${inline(f.back.name)} behind`;
    case 'water':
      return RATED[inside.water];
    case 'bend':
      return `${body.thickness}${NBSP}mm thick and ${count(body.height)}${NBSP}mm long`;
    case 'climate':
      return `${f.panel.name}, ${count(display.brightness)}${NBSP}nits`;
    case 'wear':
      return `${choice('port', details.port).name}${front.button === 'none' ? ', and no button in front' : `, ${inline(choice('frontButton', front.button).name)}`}`;
  }
}
/** What nobody has built with before, for the line above the list. Empty for a phone of proven parts. */
export function newIn(design: PhoneDesign): string {
  const [first, ...others] = newParts(design).map((part) => part.name);
  if (!first) return '';
  return others.length ? `“${first}” and ${others.length} more` : `“${first}”`;
}

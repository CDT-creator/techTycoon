import type { Facts } from '../../design/engineering';
import type { PhoneDesign } from '../../design/types';
import type { BugRow } from './bug';

const button =
  (...ids: PhoneDesign['front']['button'][]) =>
  (f: Facts) =>
    ids.includes(f.d.front.button);
const opensBy =
  (...ids: PhoneDesign['inside']['unlock'][]) =>
  (f: Facts) =>
    ids.includes(f.d.inside.unlock);
const sealed = (f: Facts) => f.d.inside.water !== 'none';

/** Bugs of the features wall: unlocking, water, sound, keys and extras. */
// prettier-ignore
export const features: BugRow[] = [
  ['codeTwice', 'features/unlock', 1, 'Asks twice', 'It asks for the code twice, as if it had not been listening.', opensBy('pin')],
  ['coldFinger', 'features/unlock', 2, 'Cold fingers', 'The fingerprint reader does not know a cold finger.', opensBy('home', 'rear', 'side', 'underScreen', 'faceAndUnder')],
  ['anyFinger', 'features/unlock', 3, 'Opens for anybody', 'With a cheap film on the glass, the reader under the screen opens for any finger.', opensBy('underScreen', 'faceAndUnder')],
  ['lyingFace', 'features/unlock', 1, 'Not in bed', 'The face scan does not know a face that is lying down.', opensBy('face', 'faceAndUnder')],
  ['brotherFace', 'features/unlock', 3, 'Knows the brother', 'The face scan opens for a brother as well.', opensBy('face')],
  ['afterYou', 'features/unlock', 1, 'After you', 'Face and finger wait for each other, and neither opens the phone.', opensBy('faceAndUnder')],
  ['gurgle', 'features/water', 1, 'Gurgles', 'After a splash the speaker gurgles for the rest of the day.', sealed],
  ['dryAlarm', 'features/water', 1, 'Cries wolf', 'It warns of water in the port on perfectly dry days.', (f) => sealed(f) && f.year >= 2015],
  ['oneNote', 'features/sound', 1, 'Rattles on one note', 'The speaker rattles on one note, and the usual ringtone ends on it.', (f) => ['mono', 'loud'].includes(f.d.inside.speakers)],
  ['fullBlast', 'features/sound', 2, 'Knows one volume', 'Whatever it was set to, it rings as if the house were on fire.', (f) => f.d.inside.speakers === 'loud'],
  ['sidesSwap', 'features/sound', 1, 'Left is right', 'Left and right change places when the phone is turned over.', (f) => f.d.inside.speakers === 'stereo'],
  ['fourthSilent', 'features/sound', 1, 'Three out of four', 'After a call, one of the four speakers says nothing until the next restart.', (f) => f.d.inside.speakers === 'quad'],
  ['socketGhost', 'features/sound', 2, 'Hears headphones', 'It believes there are headphones in the socket when there are none, and stays silent.', (f) => f.d.details.headphone],
  ['walks', 'features/sound', 1, 'Walks off tables', 'The buzzer is strong enough to walk the phone off a table.', (f) => f.d.inside.haptics === 'basic'],
  ['lateTap', 'features/sound', 1, 'Late taps', 'The tap under each key comes just after the letter, like a bad dub.', (f) => f.d.inside.haptics === 'precise'],
  ['twwice', 'features/keys', 2, 'Types twwice', 'Now and then a key writes its letter twwice.', button('keys', 'letters')],
  ['nextLetter', 'features/keys', 2, 'Next letter along', 'It writes the letter beside the one that was pressed, always the one on the left.', button('letters')],
  ['ringRuns', 'features/keys', 1, 'Runs in circles', 'Held down, the arrow ring runs past the end of the list and begins again at the top.', button('arrows')],
  ['ballRolls', 'features/keys', 2, 'Ball rolls on', 'The trackball rolls on after the thumb has stopped.', button('trackball')],
  ['homeWaits', 'features/keys', 1, 'Slow way home', 'The home button waits for a second, in case somebody meant to press it twice.', button('round', 'pill')],
  ['pocketTouch', 'features/keys', 2, 'Talks to pockets', 'The touch button answers to the lining of a pocket.', button('touch')],
  ['muteForgets', 'features/keys', 2, 'Forgets to be quiet', 'After a restart the mute switch forgets which way is silent.', (f) => f.d.details.sideKey === 'mute'],
  ['alwaysTorch', 'features/keys', 1, 'Always the torch', 'The action key switches on the torch, whatever else it was told to do.', (f) => ['action', 'both'].includes(f.d.details.sideKey)],
  ['paysTwice', 'features/extras', 3, 'Pays twice', 'Now and then a till takes the money twice.', (f) => f.d.inside.nfc],
  ['neighbourTv', 'features/extras', 1, 'Next door as well', 'The remote control works on the television, and on the one next door.', (f) => f.d.inside.infrared],
  ['penAside', 'features/extras', 2, 'Pen beside itself', 'The pen writes two millimetres to the left of its point.', (f) => f.d.details.stylus],
  ['radioWanders', 'features/extras', 1, 'Radio wanders', 'The radio leaves the news halfway through and settles on a station with accordions.', (f) => f.d.inside.fmRadio],
  ['cardForgot', 'features/extras', 2, 'Forgets its card', 'After a restart it asks for the SIM card that is in it.', (f) => f.d.details.simTray],
];

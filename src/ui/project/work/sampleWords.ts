import type { SampleAnswer } from '../../../business';
import type { ObjectId } from '../../lab/objects';

/** Names of faults that do not begin with "a". */
const NONE: Record<string, string> = {
  shades: 'One shade of one colour',
};
/** "No gap between glass and frame", from "a gap between glass and frame". */
export const without = (id: string, name: string) => NONE[id] ?? `No ${name.replace(/^an? /, '')}`;

/** What an inspector looks at whatever the phone is like. */
export const ALWAYS = ['Twelve out of twelve switch on', 'All of the screws are in'];

/** On the tag at the place itself. */
export const TAGS: Record<string, string> = {
  seam: 'A gap',
  bulge: 'It bulges',
  bend: 'It gives',
  lift: 'It lifts',
  line: 'A faint line',
  chip: 'Chipped',
  shrink: 'Too short',
  shades: 'Two shades',
  scratch: 'Scratched',
  key: 'Stays down',
  rail: 'Half open',
  creak: 'It creaks',
  ball: 'Dust',
  leak: 'Water',
  reader: 'Misses',
  crooked: 'Crooked',
  tick: 'It ticks',
  rubs: 'Rubbed off',
};

export const PICTURES: Record<Exclude<SampleAnswer['id'], 'change'>, ObjectId> = {
  fix: 'factory',
  ship: 'truck',
};
export const MEANS: Record<SampleAnswer['id'], string> = {
  fix: 'New tools, and the fault is gone',
  ship: 'Reviewers will name the fault',
  change: 'Your choice goes, and the fault',
};
export const DECIDE: Record<SampleAnswer['id'], string> = {
  fix: 'Set it up again',
  ship: 'Ship it like this',
  change: 'Change it',
};
/** Said in the garage afterwards. */
export const DECIDED: Record<SampleAnswer['id'], string> = {
  fix: 'The line is being set up again.',
  ship: 'It goes out as it is.',
  change: 'The factory builds it the new way.',
};

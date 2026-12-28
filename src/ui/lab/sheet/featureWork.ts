import type { Work } from '../../../design/engineering';
import { template } from '../../../design/templates';
import type { PhoneDesign } from '../../../design/types';
import { figuresOf } from '../../design/figures';
import { patch } from '../../design/panel';

type Change = (d: PhoneDesign) => PhoneDesign;

/** Every feature that takes days, and the phone without it. */
const WITHOUT: [name: string, leaveOut: Change][] = [
  ['the stylus', patch('details', { stylus: false })],
  ['the water seals', patch('inside', { water: 'none' })],
  ['the lock that knows you', patch('inside', { unlock: 'pin' })],
  ['the fan', patch('inside', { cooling: 'none' })],
  ['the speakers', patch('inside', { speakers: 'mono' })],
  ['the buzzer', patch('inside', { haptics: 'basic' })],
  ['paying in shops', patch('inside', { nfc: false })],
  ['wireless charging', patch('inside', { wireless: 0 })],
  ['the card slot', patch('details', { cardSlot: false })],
  ['the back that comes off', patch('details', { openBack: false })],
  ['the radio', patch('inside', { fmRadio: false })],
  ['the remote control', patch('inside', { infrared: false })],
  ['the headphone socket', patch('details', { headphone: false })],
  ['the SIM tray', patch('details', { simTray: false })],
  ['the spare key', patch('details', { sideKey: 'none' })],
  ['the button on the front', patch('front', { button: 'none' })],
];

export interface FeatureWork extends Work {
  /** What takes most of the days, the greediest first. */
  most: { name: string; days: number }[];
  /** The same for the middle phone of its year. */
  usual: Work;
}

/** What all the features of a phone together ask of the engineers and the factory. */
export function featureWork(design: PhoneDesign): FeatureWork {
  const { days, faults } = figuresOf(design).work;
  const most = WITHOUT.map(([name, leaveOut]) => ({
    name,
    days: days - figuresOf(leaveOut(design)).work.days,
  }))
    .filter((f) => f.days > 0)
    .sort((a, b) => b.days - a.days)
    .slice(0, 2);
  return { days, faults, most, usual: figuresOf(template(design.year, 'middle')).work };
}

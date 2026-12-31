import type { HandTrial } from '../../../../business';
import type { Phone } from '../machine';
import { openAbout } from './about';
import { openButtonhole } from './buttonhole';
import { openCall } from './call';
import { openCamera } from './camera';
import { openDay } from './day';
import { openMeasure } from './measure';
import { openSong } from './song';
import { openWrite } from './write';

export type AppId = 'game' | 'measure' | 'day' | 'about' | 'call' | 'write' | 'camera' | 'song';
/** In the order in which they stand on the first page. The last four are its shelf. */
export const APPS: readonly AppId[] = [
  'game',
  'measure',
  'day',
  'about',
  'call',
  'write',
  'camera',
  'song',
];

/** What came of something that was done to its end, in a sentence or two. */
export interface Report {
  app: AppId;
  title: string;
  text: string;
}

/** Something that runs on a held phone. It draws on `phone.c` and knows no time but the one it is given. */
export interface App {
  /** Lets some time pass. True while something moves, so that another picture is due. */
  tick(dt: number): boolean;
  draw(): void;
  touch(kind: 'down' | 'move' | 'up', x: number, y: number): void;
  /** How hard it makes the chip work, 0 to 1. With any at all it is drawn as games are. */
  readonly load?: number;
  /** A key at the edge of the phone is pressed. True when the app has a use for it. */
  key?(which: 'home' | 'power'): boolean;
  /** A letter from the keyboard under the screen, for a phone that has one. ⌫ and ↵ are letters as well. */
  type?(cap: string): void;
  /** Whether it waits for a cable, or has one in. */
  readonly cable?: 'wanted' | 'in';
  plugIn?(): void;
  /** Another thing is opened over it, it comes back, and it is closed for good. */
  rest?(): void;
  wake?(): void;
  close?(): void;
}

interface Entry {
  name: string;
  /** What it takes to open beside an ordinary app. */
  size: number;
  /** The test of one's own that is done with it, if there is one. */
  trial?: HandTrial;
  /** It turns with the player's phone. Everything else stays upright, as pages do. */
  lies?: true;
  open(phone: Phone): App;
}
export const apps: Record<AppId, Entry> = {
  game: { name: 'Buttonhole', size: 1.9, trial: 'game', lies: true, open: openButtonhole },
  measure: { name: 'Measure', size: 1, trial: 'measure', open: openMeasure },
  day: { name: 'A day', size: 0.9, trial: 'day', open: openDay },
  camera: { name: 'Camera', size: 1.3, trial: 'camera', lies: true, open: openCamera },
  song: { name: 'Song', size: 1, trial: 'song', open: openSong },
  call: { name: 'Phone', size: 0.6, open: openCall },
  write: { name: 'Messages', size: 0.8, open: openWrite },
  about: { name: 'This phone', size: 0.6, trial: 'use', open: openAbout },
};
export const appFor = (trial: HandTrial): AppId => APPS.find((id) => apps[id].trial === trial)!;

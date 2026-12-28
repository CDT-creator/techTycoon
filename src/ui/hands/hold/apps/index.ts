import type { HandTrial } from '../../../../business';
import type { Phone } from '../machine';
import { openAbout } from './about';
import { openButtonhole } from './buttonhole';
import { openCamera } from './camera';
import { openDay } from './day';
import { openMeasure } from './measure';
import { openSong } from './song';

export type AppId = 'game' | 'measure' | 'day' | 'camera' | 'song' | 'about';
/** In the order in which they stand on the first page. */
export const APPS: readonly AppId[] = ['game', 'measure', 'day', 'camera', 'song', 'about'];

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
  /** Another thing is opened over it, it comes back, and it is closed for good. */
  rest?(): void;
  wake?(): void;
  close?(): void;
}

interface Entry {
  name: string;
  /** What it takes to open beside an ordinary app. */
  size: number;
  /** The test of one's own that is done with it. */
  trial: HandTrial;
  open(phone: Phone): App;
}
export const apps: Record<AppId, Entry> = {
  game: { name: 'Buttonhole', size: 1.9, trial: 'game', open: openButtonhole },
  measure: { name: 'Measure', size: 1, trial: 'measure', open: openMeasure },
  day: { name: 'A day', size: 0.9, trial: 'day', open: openDay },
  camera: { name: 'Camera', size: 1.3, trial: 'camera', open: openCamera },
  song: { name: 'Song', size: 1, trial: 'song', open: openSong },
  about: { name: 'This phone', size: 0.6, trial: 'use', open: openAbout },
};
export const appFor = (trial: HandTrial): AppId => APPS.find((id) => apps[id].trial === trial)!;

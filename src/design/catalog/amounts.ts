import { arriving, type When } from '../days';
import type { Amount } from './types';

type Row = [value: number, arrives: When, cost: number, blurb: string];
/** The steps of a ladder: how much, the year or the day it arrives, its cost, and what it is good for. */
const ladder = (rows: Row[]): Amount[] =>
  rows.map(([value, arrives, cost, blurb]) => ({ value, ...arriving(arrives), cost, blurb }));

/** Gigabytes of memory. */
// prettier-ignore
export const ram = ladder([
  [0.125, 2007, 8, 'Holds one small app at a time.'],
  [0.25, 2007, 12, 'Holds a small app and the music player.'],
  [0.5, '2009-12-14', 14, 'Holds a few small apps at once.'],
  [1, '2011-02-22', 16, 'Holds several web pages, or one good game.'],
  [2, '2012-05-18', 18.5, 'Holds a large game, or a dozen small apps.'],
  [3, '2013-09-25', 21, 'Holds a large game while you answer a message.'],
  [4, '2015-03-09', 23.5, 'Holds two or three large apps side by side.'],
  [6, '2016-03-08', 27.5, 'Holds a whole morning of apps without letting go.'],
  [8, '2017-06-20', 32, 'Holds dozens of apps, and a film being cut.'],
  [12, '2019-03-08', 42, 'Holds the biggest games and the longest videos.'],
  [16, '2020-03-06', 54, 'Holds what a laptop holds, AI helpers included.'],
  [24, '2023-07-11', 82, 'Holds more than most laptops. Mostly for show.'],
]);

/** Gigabytes of storage. */
// prettier-ignore
export const storage = ladder([
  [0.5, 2007, 3.5, 'A hundred songs, or a few hundred photos.'],
  [2, 2007, 6.5, 'Around 500 songs.'],
  [4, 2007, 10, 'Around 1,000 songs, or two films.'],
  [8, 2007, 16, 'Music, photos and a few films together.'],
  [16, '2008-02-05', 20, 'A full music collection and plenty of apps.'],
  [32, '2009-06-09', 24, 'Several large games with room for photos.'],
  [64, '2011-09-29', 28, 'Thousands of photos and a shelf of films.'],
  [128, '2014-09-19', 33, 'Years of photos, and the videos that go with them.'],
  [256, '2016-02-08', 42, 'Room for 4K video and large games.'],
  [512, '2018-04-12', 62, 'For people who film a lot.'],
  [1024, '2019-03-08', 100, 'A whole photo library, always with you.'],
  [2048, '2025-09-19', 150, 'Hours of studio-quality video. Few will fill it.'],
]);

/** Times a second the picture can change, in hertz. */
// prettier-ignore
export const refresh = ladder([
  [60, 2007, 0, 'Smooth enough to read by, and easy on the battery.'],
  [75, '2018-07-02', 0.6, 'A slight improvement, at a slight price.'],
  [90, '2019-05-14', 1.2, 'Clearly smoother scrolling for a little power.'],
  [120, '2017-11-15', 3, 'Very smooth, and the battery pays for it.'],
  [144, '2019-12-19', 4, 'For fast games. Hard to tell from 120 elsewhere.'],
  [165, '2021-03-11', 5.5, 'As much as an eye can follow, and hungry with it.'],
]);

/** Watts through the cable. Zero means no wired charging. */
// prettier-ignore
export const charge = ladder([
  [0, '2019-10-21', 0, 'No cable at all. Needs wireless charging.'],
  [2.5, 2007, 0.5, 'A trickle from any old plug. Strictly for the night.'],
  [5, 2007, 0.8, 'Plug it in at bedtime. Any charger will do.'],
  [10, '2011-07-18', 1.2, 'Still for the bedside, though a long lunch helps.'],
  [15, '2013-12-02', 1.6, 'A top-up before going out is worth the trouble.'],
  [18, '2015-02-23', 2, 'A short stop at a socket goes a useful way.'],
  [25, '2018-01-29', 2.6, 'Quick top-ups, and the battery hardly notices.'],
  [33, '2019-02-11', 3.2, 'Plug it in, pack a bag, and you are nearly there.'],
  [45, '2019-08-23', 4, 'Brisk, and the battery stays healthy.'],
  [65, '2020-01-13', 5.2, 'A shower and a coffee. The phone gets warm.'],
  [90, '2022-02-21', 6.4, 'One coffee will do. Needs a larger charger.'],
  [120, '2020-08-16', 8.5, 'Done before the coffee is cold. Ages the battery sooner.'],
  [150, '2022-03-30', 11, 'Done before the coffee is made. Hot and hard on the battery.'],
  [240, '2023-02-15', 16, 'Barely time to find a cup. The charger is the size of a brick.'],
]);

/** Watts without a cable. */
// prettier-ignore
export const wireless = ladder([
  [0, 2007, 0, 'Cable only. Keeps the phone thinner and cheaper.'],
  [5, '2009-06-06', 3.5, 'Set it down at night, pick it up full.'],
  [10, '2015-08-21', 4, 'Useful top-ups between two phone calls.'],
  [15, '2018-10-16', 4.6, 'Fills up while you sit at a desk. Warms the back.'],
  [25, '2020-03-16', 6, 'As quick as an ordinary cable. Wants a good pad.'],
  [30, '2020-04-20', 7, 'Quick, as long as it sits on its own stand.'],
  [50, '2020-08-16', 9.5, 'As fast as a good cable. The stand needs a fan.'],
  [80, '2023-01-30', 14, 'Faster than most cables. Hot, and wasteful with power.'],
]);

import type { Amount } from './types';

/** Gigabytes of memory. */
export const ram: Amount[] = [
  { value: 0.125, year: 2007, cost: 8, blurb: 'Holds one small app at a time.' },
  { value: 0.25, year: 2007, cost: 12, blurb: 'Holds a small app and the music player.' },
  { value: 0.5, year: 2009, cost: 14, blurb: 'Holds a few small apps at once.' },
  { value: 1, year: 2011, cost: 16, blurb: 'Holds several web pages, or one good game.' },
  { value: 2, year: 2012, cost: 18.5, blurb: 'Holds a large game, or a dozen small apps.' },
  { value: 3, year: 2013, cost: 21, blurb: 'Holds a large game while you answer a message.' },
  { value: 4, year: 2015, cost: 23.5, blurb: 'Holds two or three large apps side by side.' },
  { value: 6, year: 2016, cost: 27.5, blurb: 'Holds a whole morning of apps without letting go.' },
  { value: 8, year: 2017, cost: 32, blurb: 'Holds dozens of apps, and a film being cut.' },
  { value: 12, year: 2019, cost: 42, blurb: 'Holds the biggest games and the longest videos.' },
  { value: 16, year: 2020, cost: 54, blurb: 'Holds what a laptop holds, AI helpers included.' },
  { value: 24, year: 2023, cost: 82, blurb: 'Holds more than most laptops. Mostly for show.' },
];

/** Gigabytes of storage. */
export const storage: Amount[] = [
  { value: 0.5, year: 2007, cost: 3.5, blurb: 'A hundred songs, or a few hundred photos.' },
  { value: 2, year: 2007, cost: 6.5, blurb: 'Around 500 songs.' },
  { value: 4, year: 2007, cost: 10, blurb: 'Around 1,000 songs, or two films.' },
  { value: 8, year: 2007, cost: 16, blurb: 'Music, photos and a few films together.' },
  { value: 16, year: 2008, cost: 20, blurb: 'A full music collection and plenty of apps.' },
  { value: 32, year: 2009, cost: 24, blurb: 'Several large games with room for photos.' },
  { value: 64, year: 2011, cost: 28, blurb: 'Thousands of photos and a shelf of films.' },
  { value: 128, year: 2014, cost: 33, blurb: 'Years of photos, and the videos that go with them.' },
  { value: 256, year: 2016, cost: 42, blurb: 'Room for 4K video and large games.' },
  { value: 512, year: 2018, cost: 62, blurb: 'For people who film a lot.' },
  { value: 1024, year: 2019, cost: 100, blurb: 'A whole photo library, always with you.' },
  { value: 2048, year: 2025, cost: 150, blurb: 'Hours of studio-quality video. Few will fill it.' },
];

/** Times a second the picture can change, in hertz. */
export const refresh: Amount[] = [
  { value: 60, year: 2007, cost: 0, blurb: 'Smooth enough to read by, and easy on the battery.' },
  { value: 75, year: 2018, cost: 0.6, blurb: 'A slight improvement, at a slight price.' },
  { value: 90, year: 2019, cost: 1.2, blurb: 'Clearly smoother scrolling for a little power.' },
  {
    value: 120,
    year: 2017,
    cost: 3,
    blurb: 'Very smooth, and the battery pays for it.',
  },
  { value: 144, year: 2019, cost: 4, blurb: 'For fast games. Hard to tell from 120 elsewhere.' },
  { value: 165, year: 2021, cost: 5.5, blurb: 'As much as an eye can follow, and hungry with it.' },
];

/** Watts through the cable. Zero means no wired charging. */
export const charge: Amount[] = [
  { value: 0, year: 2019, cost: 0, blurb: 'No cable at all. Needs wireless charging.' },
  {
    value: 2.5,
    year: 2007,
    cost: 0.5,
    blurb: 'A trickle from any old plug. Strictly for the night.',
  },
  { value: 5, year: 2007, cost: 0.8, blurb: 'Plug it in at bedtime. Any charger will do.' },
  { value: 10, year: 2011, cost: 1.2, blurb: 'Still for the bedside, though a long lunch helps.' },
  { value: 15, year: 2013, cost: 1.6, blurb: 'A top-up before going out is worth the trouble.' },
  { value: 18, year: 2015, cost: 2, blurb: 'A short stop at a socket goes a useful way.' },
  { value: 25, year: 2018, cost: 2.6, blurb: 'Quick top-ups, and the battery hardly notices.' },
  { value: 33, year: 2019, cost: 3.2, blurb: 'Plug it in, pack a bag, and you are nearly there.' },
  { value: 45, year: 2019, cost: 4, blurb: 'Brisk, and the battery stays healthy.' },
  { value: 65, year: 2020, cost: 5.2, blurb: 'A shower and a coffee. The phone gets warm.' },
  { value: 90, year: 2022, cost: 6.4, blurb: 'One coffee will do. Needs a larger charger.' },
  {
    value: 120,
    year: 2020,
    cost: 8.5,
    blurb: 'Done before the coffee is cold. Ages the battery sooner.',
  },
  {
    value: 150,
    year: 2022,
    cost: 11,
    blurb: 'Done before the coffee is made. Hot and hard on the battery.',
  },
  {
    value: 240,
    year: 2023,
    cost: 16,
    blurb: 'Barely time to find a cup. The charger is the size of a brick.',
  },
];

/** Watts without a cable. */
export const wireless: Amount[] = [
  { value: 0, year: 2007, cost: 0, blurb: 'Cable only. Keeps the phone thinner and cheaper.' },
  { value: 5, year: 2009, cost: 3.5, blurb: 'Set it down at night, pick it up full.' },
  { value: 10, year: 2015, cost: 4, blurb: 'Useful top-ups between two phone calls.' },
  { value: 15, year: 2018, cost: 4.6, blurb: 'Fills up while you sit at a desk. Warms the back.' },
  { value: 25, year: 2020, cost: 6, blurb: 'As quick as an ordinary cable. Wants a good pad.' },
  { value: 30, year: 2020, cost: 7, blurb: 'Quick, as long as it sits on its own stand.' },
  { value: 50, year: 2021, cost: 9.5, blurb: 'As fast as a good cable. The stand needs a fan.' },
  {
    value: 80,
    year: 2023,
    cost: 14,
    blurb: 'Faster than most cables. Hot, and wasteful with power.',
  },
];

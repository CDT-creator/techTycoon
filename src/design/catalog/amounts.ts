import type { Amount } from './types';

/** Gigabytes of memory. */
export const ram: Amount[] = [
  { value: 0.125, year: 2007, cost: 3, blurb: 'One app at a time.' },
  { value: 0.25, year: 2007, cost: 5, blurb: 'Music keeps playing while you browse.' },
  { value: 0.5, year: 2009, cost: 7, blurb: 'Switches between a few apps without reloading.' },
  { value: 1, year: 2011, cost: 10, blurb: 'Comfortable with several web pages open.' },
  { value: 2, year: 2012, cost: 13, blurb: 'Room for larger games and a dozen apps.' },
  { value: 3, year: 2013, cost: 16, blurb: 'Large games stay open while you answer a message.' },
  { value: 4, year: 2015, cost: 18, blurb: 'The least a modern phone runs well with.' },
  { value: 6, year: 2016, cost: 22, blurb: 'Smooth for years of updates.' },
  { value: 8, year: 2017, cost: 27, blurb: 'Dozens of apps stay ready. Plenty for most people.' },
  { value: 12, year: 2019, cost: 38, blurb: 'Keeps big games in memory and edits long videos.' },
  { value: 16, year: 2020, cost: 50, blurb: 'Room for AI features on the phone itself.' },
  { value: 24, year: 2023, cost: 76, blurb: 'More than most laptops. Mostly for show today.' },
];

/** Gigabytes of storage. */
export const storage: Amount[] = [
  { value: 0.5, year: 2007, cost: 2, blurb: 'A hundred songs, or a few hundred photos.' },
  { value: 2, year: 2007, cost: 5, blurb: 'Around 500 songs.' },
  { value: 4, year: 2007, cost: 9, blurb: 'Around 1,000 songs, or two films.' },
  { value: 8, year: 2007, cost: 14, blurb: 'Music, photos and a few films together.' },
  { value: 16, year: 2008, cost: 18, blurb: 'A full music collection and plenty of apps.' },
  { value: 32, year: 2009, cost: 22, blurb: 'Several large games with room for photos.' },
  { value: 64, year: 2011, cost: 26, blurb: 'Enough for people who rarely delete anything.' },
  { value: 128, year: 2014, cost: 30, blurb: 'Two years of photos and video for most people.' },
  { value: 256, year: 2016, cost: 38, blurb: 'Room for 4K video and large games.' },
  { value: 512, year: 2018, cost: 58, blurb: 'For people who film a lot.' },
  { value: 1024, year: 2019, cost: 96, blurb: 'A whole photo library, always with you.' },
  { value: 2048, year: 2025, cost: 170, blurb: 'Hours of studio-quality video. Few will fill it.' },
];

/** Times a second the picture can change, in hertz. */
export const refresh: Amount[] = [
  { value: 60, year: 2007, cost: 0, blurb: 'The standard. Easy on the battery.' },
  { value: 75, year: 2018, cost: 0.8, blurb: 'A slight improvement that costs almost nothing.' },
  { value: 90, year: 2019, cost: 1.5, blurb: 'Clearly smoother scrolling for a little power.' },
  { value: 120, year: 2017, cost: 3, blurb: 'Very smooth. Uses up to a fifth more battery.' },
  { value: 144, year: 2019, cost: 4.5, blurb: 'For fast games. Hard to tell from 120 elsewhere.' },
  { value: 165, year: 2021, cost: 6, blurb: 'The smoothest there is, and the hungriest.' },
];

/** Watts through the cable. Zero means no wired charging. */
export const charge: Amount[] = [
  { value: 0, year: 2019, cost: 0, blurb: 'No cable at all. Needs wireless charging.' },
  { value: 2.5, year: 2007, cost: 0.4, blurb: 'Charge it overnight.' },
  { value: 5, year: 2007, cost: 0.6, blurb: 'Full in about three hours.' },
  { value: 10, year: 2011, cost: 0.9, blurb: 'Full in about two and a half hours.' },
  { value: 15, year: 2013, cost: 1.3, blurb: 'Half full in 45 minutes.' },
  { value: 18, year: 2015, cost: 1.6, blurb: 'Half full in under 40 minutes.' },
  { value: 25, year: 2018, cost: 2.2, blurb: 'Half full in half an hour.' },
  { value: 33, year: 2019, cost: 2.7, blurb: 'Full in just over an hour.' },
  { value: 45, year: 2019, cost: 3.6, blurb: 'Full in an hour. The battery stays healthy.' },
  { value: 65, year: 2020, cost: 5, blurb: 'Full in about 40 minutes. The phone gets warm.' },
  { value: 90, year: 2022, cost: 6.8, blurb: 'Full in half an hour. Needs a larger charger.' },
  {
    value: 120,
    year: 2020,
    cost: 8.5,
    blurb: 'Full in about 20 minutes. Ages the battery sooner.',
  },
  {
    value: 150,
    year: 2022,
    cost: 11,
    blurb: 'Full in about 15 minutes. Hot and hard on the battery.',
  },
  {
    value: 240,
    year: 2023,
    cost: 16,
    blurb: 'Full in ten minutes. The charger is the size of a brick.',
  },
];

/** Watts without a cable. */
export const wireless: Amount[] = [
  { value: 0, year: 2007, cost: 0, blurb: 'Cable only. Keeps the phone thinner and cheaper.' },
  { value: 5, year: 2009, cost: 3.5, blurb: 'Set it down at night, pick it up full.' },
  { value: 10, year: 2015, cost: 4, blurb: 'Useful top-ups at a desk. Warms the back.' },
  { value: 15, year: 2018, cost: 4.6, blurb: 'Full in about two and a half hours.' },
  { value: 25, year: 2020, cost: 6, blurb: 'Half full in about 45 minutes.' },
  { value: 30, year: 2020, cost: 7, blurb: 'Half full in 35 minutes. Needs its own stand.' },
  { value: 50, year: 2021, cost: 9.5, blurb: 'As fast as a good cable. The stand needs a fan.' },
  { value: 80, year: 2023, cost: 14, blurb: 'Full in 40 minutes. Hot, and wasteful with power.' },
];

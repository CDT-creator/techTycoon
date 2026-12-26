import type { PhoneDesign } from '../../design/types';

/** One thing buyers of a year look for when they open the box. */
export interface Expectation {
  id: string;
  /** What people call it. */
  name: string;
  /** Any of these will do. The first is the one to add. */
  any: string[];
  /** `must`: its absence is held against the phone. `nice`: welcome, not missed by all. */
  weight: 'must' | 'nice';
  why: string;
}

/** The last year in which a phone without a charger was a surprise. */
const LAST_CHARGER = 2019;

/** What people who buy this phone, in its year, expect to find. */
export function expectations(d: PhoneDesign): Expectation[] {
  const { year } = d;
  const { port, headphone, simTray } = d.details;
  const { charge, wireless } = d.inside;
  const wired = port !== 'none' && charge > 0;
  const list: (Expectation | false)[] = [
    wired && {
      id: 'cable',
      name: 'A cable',
      any: ['cable', 'cableBraided'],
      weight: 'must',
      why: year < 2020 ? 'Every phone comes with one.' : 'The one thing still in every box.',
    },
    year <= LAST_CHARGER &&
      charge > 0 && {
        id: 'charger',
        name: 'A charger',
        any: [
          ...(!wired && wireless > 0 ? ['chargerDesk'] : []),
          ...(charge >= 15 && year >= 2014
            ? ['chargerFast', 'charger']
            : ['charger', 'chargerFast']),
          'chargerDesk',
        ],
        weight: 'must',
        why:
          year < 2014
            ? `In ${year} nobody has a drawer full of them yet.`
            : `Leaving it out in ${year} would make the news.`,
      },
    headphone &&
      year <= 2018 && {
        id: 'earphones',
        name: 'Earphones',
        any: ['earphones', 'earbuds'],
        weight: 'nice',
        why: 'Most rivals put a simple pair in.',
      },
    !headphone &&
      port !== 'none' &&
      year >= 2016 &&
      year <= 2019 && {
        id: 'adapter',
        name: 'A way to use old headphones',
        any: ['adapter', 'earbuds'],
        weight: 'nice',
        why: 'The missing socket is still a sore point.',
      },
    {
      id: 'guide',
      name: 'Something to read',
      any: ['guide', 'letter'],
      weight: 'nice',
      why: 'A few pages save a call to support.',
    },
    simTray &&
      year >= 2012 && {
        id: 'simPin',
        name: 'A pin for the SIM tray',
        any: ['simPin'],
        weight: 'nice',
        why: 'A paper clip works, but it looks careless.',
      },
    year >= 2018 && {
      id: 'case',
      name: 'Some protection',
      any: ['caseClear', 'caseLeather', 'screenFilm'],
      weight: 'nice',
      why: 'Many rivals now add a clear case.',
    },
  ];
  return list.filter((e) => e !== false);
}

/** What has changed about boxes by this year, in a sentence. */
export function habitOf(year: number): string {
  if (year <= 2011)
    return 'A full box is normal. People expect to plug in, listen and call at once.';
  if (year <= 2015) return 'Cable, charger and earphones are standard. A SIM pin is polite.';
  if (year <= LAST_CHARGER) return 'A charger is still a must. Headphone sockets are disappearing.';
  if (year <= 2022)
    return 'The first makers have dropped the charger. Buyers grumble, then get used to it.';
  return 'A cable is enough. A charger is a pleasant surprise, and some call it waste.';
}

export const has = (d: PhoneDesign, e: Expectation) =>
  e.any.some((id) => d.box.contents.includes(id));

/** The plainer and the better version of the same thing. Nobody needs both. */
const TWINS: Record<string, string> = {
  cable: 'cableBraided',
  cableBraided: 'cable',
  charger: 'chargerFast',
  chargerFast: 'charger',
};

/** Puts something in or takes it out. A better cable takes the place of the plain one. */
export function toggleItem(contents: readonly string[], id: string): string[] {
  if (contents.includes(id)) return contents.filter((x) => x !== id);
  const twin = TWINS[id];
  if (!twin || !contents.includes(twin)) return [...contents, id];
  return contents.map((x) => (x === twin ? id : x));
}

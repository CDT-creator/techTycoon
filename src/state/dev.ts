/**
 * Test companies: copies that dev mode may do anything with. Every build knows them, so that none
 * is ever taken for a real one. What dev mode does to them is in `src/ui/dev` and is not in the shops.
 *
 * The mark is a line in the diary, because a diary is kept word for word by every save, copy and
 * save code. A long diary drops its oldest lines, so `keepMark` has to run wherever the game does.
 */
import type { StoreApi } from 'zustand';
import type { Business } from '../business';
import type { PhoneDesign } from '../design/types';
import type { DiaryEntry, GameState, Screen } from './types';

type Store = Pick<StoreApi<GameState>, 'getState' | 'setState' | 'subscribe'>;

/** What dev mode changes: a company with a calendar, and its phones. */
export interface World {
  business: Business;
  designs: PhoneDesign[];
}

const KEY = 'dev';
const TEXT = 'Made this a test company';
const EVERY_PART = `${TEXT} with every part`;

const markIn = (diary: readonly DiaryEntry[]) => diary.find(({ key }) => key === KEY);
export const isTest = ({ diary }: Pick<GameState, 'diary'>) => !!markIn(diary);
/** Whether its phones may be made of anything, whatever the year. */
export const hasEveryPart = ({ diary }: Pick<GameState, 'diary'>) =>
  markIn(diary)?.text === EVERY_PART;

/** Puts the mark back whenever newer lines have pushed it out. Returns what ends that. */
export const keepMark = (store: Store) =>
  store.subscribe((now, was) => {
    // Another company in the same place comes with a diary of its own.
    if (now.diary === was.diary || now.company !== was.company) return;
    const mark = markIn(was.diary);
    if (mark && !markIn(now.diary)) store.setState({ diary: [...now.diary, mark] });
  });

/** Letters a company has for its name, less those of the ending. */
const NAME = 14;

/**
 * Copies the company to a free place, as a test company, and opens it. The copy is marked before it
 * is written, so there is never one without a mark. Null where it could not be done.
 */
export function copyForTests({ getState }: Store): number | null {
  const save = getState().saveOf();
  if (!save?.company || !save.business) return null;
  const { company, diary } = save;
  const name = `${[...company.name].slice(0, NAME).join('').trimEnd()} (Dev)`;
  const mark = { at: Date.now(), key: KEY, text: TEXT };
  return getState().addGame({ ...save, company: { ...company, name }, diary: [mark, ...diary] });
}

/**
 * The only way in which dev mode changes a game. False, and nothing has happened, where the company
 * is not a test company.
 */
export function changeTest(
  { getState, setState }: Store,
  change: Partial<World & { diary: DiaryEntry[]; stack: Screen[] }>,
): boolean {
  if (!isTest(getState()) || !getState().business) return false;
  setState({ ...change, running: false, past: [], future: [] });
  getState().saveNow();
  return true;
}

/** Writes down in the mark whether every part is on the shelves. */
export const withEveryPart = (diary: DiaryEntry[], on: boolean): DiaryEntry[] =>
  diary.map((line) => (line.key === KEY ? { ...line, text: on ? EVERY_PART : TEXT } : line));

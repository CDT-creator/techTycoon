import type { PhoneDesign } from '../../design/types';
import type { DiaryEntry } from '../../state/store';

/** What was done to one phone on one day. */
export interface RecapGroup {
  /** Missing for things that are not about a phone. */
  designId?: string;
  /** "Yesterday evening", ready to start a sentence. */
  when: string;
  /** Diary sentences, in the order they happened. */
  things: string[];
}

const DAY = 86_400_000;
const midnight = (t: number) => new Date(t).setHours(0, 0, 0, 0);
/** Whole days between two moments, by the calendar. Rounded, for days that lose an hour. */
const daysBetween = (from: number, to: number) => Math.round((midnight(to) - midnight(from)) / DAY);

const partOfDay = (hour: number) => (hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening');

/** When something happened, the way a person would say it. */
export function when(at: number, now: number): string {
  const days = daysBetween(at, now);
  const hour = new Date(at).getHours();
  const part = partOfDay(hour);
  if (hour < 5 && days === 0) return 'Late last night';
  if (days <= 0)
    return part === 'morning' && new Date(now).getHours() >= 12 ? 'This morning' : 'Earlier today';
  if (days === 1) return `Yesterday ${part}`;
  const date = (form: Intl.DateTimeFormatOptions) => new Date(at).toLocaleDateString('en-GB', form);
  if (days < 7) return `On ${date({ weekday: 'long' })}`;
  if (days < 14) return 'Last week';
  const sameYear = new Date(at).getFullYear() === new Date(now).getFullYear();
  return `On ${date({ day: 'numeric', month: 'long', ...(sameYear ? {} : { year: 'numeric' }) })}`;
}

/** The diary up to the end of the last visit, by phone and day, newest first. */
export function recap(diary: DiaryEntry[], until: number, now: number): RecapGroup[] {
  const groups = new Map<string, RecapGroup>();
  const entries = diary.filter((e) => e.at <= until).toSorted((a, b) => b.at - a.at);
  for (const e of entries) {
    const key = `${midnight(e.at)} ${e.designId ?? ''}`;
    const group = groups.get(key);
    if (group) group.things.unshift(e.text);
    else groups.set(key, { designId: e.designId, when: when(e.at, now), things: [e.text] });
  }
  return [...groups.values()];
}

const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
const list = (items: string[]) =>
  items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Says a name once. After that "the battery of Nightjar" and "Nightjar's battery"
 * are "its battery", and Nightjar itself is "it".
 */
function useIt(things: string[], name: string | undefined): string[] {
  if (!name) return things;
  const word = `(?<![\\p{L}\\p{N}])${escape(name)}(?![\\p{L}\\p{N}])`;
  const swaps: [RegExp, string][] = [
    [new RegExp(`\\bthe ${word} box`, 'gu'), 'its box'],
    [new RegExp(`\\bthe ((?:(?!the )[^,:])+?) (?:of|on) ${word}`, 'gu'), 'its $1'],
    [new RegExp(`${word}['’]s`, 'gu'), 'its'],
    [new RegExp(`${word}(?! box| copy)`, 'gu'), 'it'],
  ];
  let said = false;
  return things.map((text) => {
    const next = said ? swaps.reduce((t, [from, to]) => t.replace(from, to), text) : text;
    said ||= new RegExp(word, 'u').test(text);
    return next;
  });
}
/** "Chose how it unlocks: by code" has to sit in the middle of a list. */
const inList = (text: string) => lower(text).replace(/: (.+)$/, ' ($1)');

const MOST = 3;

/** One group as a sentence: "Yesterday evening you gave Nightjar a cork back and moved its logo." */
function sentence(group: RecapGroup, designs: PhoneDesign[], opening: string, count = MOST) {
  const name = designs.find((d) => d.id === group.designId)?.name;
  const things = useIt(group.things.slice(-count), name).map(inList);
  const more = group.things.length > count ? ', among other things' : '';
  return `${opening} you ${list(things)}${more}.`;
}

/** Letters that fit on about three lines of a phone, or on two. */
export const ROOM = { usual: 135, short: 80 };

/** The last thing worked on and, if there is room, the thing before it. */
export function summary(groups: RecapGroup[], designs: PhoneDesign[], room = ROOM.usual): string {
  const [last, before] = groups;
  if (!last) return '';
  const tries = [3, 2, 1].map((count) => sentence(last, designs, last.when, count));
  const first = tries.find((t) => t.length <= room) ?? tries.at(-1)!;
  if (!before) return first;
  const opening = before.when === last.when ? 'Before that' : before.when;
  const both = `${first} ${sentence(before, designs, opening, 1)}`;
  return both.length <= room ? both : first;
}

export interface Greeting {
  title: string;
  text: string;
  /** Present when there is a longer list to look at. */
  groups: RecapGroup[];
}

interface Visit {
  founder: string;
  designs: PhoneDesign[];
  /** The phone that was changed last, if there is one. */
  last: PhoneDesign | undefined;
  diary: DiaryEntry[];
  previousVisit: number;
  /** Letters there is room for. */
  room?: number;
}

/**
 * The recap is for picking up the thread, so it steps aside as soon as something
 * has been done in this visit.
 */
export function greet(
  { founder, designs, last, diary, previousVisit, room }: Visit,
  now: number,
): Greeting {
  const busy = diary.some((e) => e.at > previousVisit);
  const groups = busy ? [] : recap(diary, previousVisit, now);
  if (groups.length)
    return { title: `Welcome back, ${founder}`, text: summary(groups, designs, room), groups };
  if (!last)
    return { title: `Hello, ${founder}`, text: 'The bench is clear and the lamps are on.', groups };
  const part = partOfDay(new Date(now).getHours());
  return {
    title: `Good ${part}, ${founder}`,
    text: `${last.name} is just where you left it.`,
    groups,
  };
}

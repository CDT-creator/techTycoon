import { describe, expect, it } from 'vitest';
import { newPhone } from '../../design/defaults';
import type { DiaryEntry } from '../../state/store';
import { greeting, lately, recap, summary, when } from './recap';

const time = (day: number, hour: number, minute = 0) =>
  new Date(2026, 4, day, hour, minute).getTime();
/** Wednesday 20 May 2026, half past three in the afternoon. */
const now = time(20, 15, 30);
const nightjar = newPhone({ id: 'a', name: 'Nightjar' });
const pebble = newPhone({ id: 'b', name: 'Pebble (2)' });
const designs = [nightjar, pebble];
const did = (at: number, text: string, designId?: string): DiaryEntry => ({
  at,
  key: text,
  text,
  designId,
});
const tell = (...diary: DiaryEntry[]) => summary(recap(diary, now, now), designs);

describe('when', () => {
  it.each([
    [time(20, 9), 'This morning'],
    [time(20, 14), 'Earlier today'],
    [time(20, 1), 'Late last night'],
    [time(19, 21), 'Yesterday evening'],
    [time(19, 0, 5), 'Yesterday morning'],
    [time(16, 12), 'On Saturday'],
    [time(10, 12), 'Last week'],
    [time(1, 12), 'On 1 May'],
    [new Date(2025, 11, 3, 12).getTime(), 'On 3 December 2025'],
  ])('puts %s into words', (at, words) => expect(when(at, now)).toBe(words));
});

describe('recap', () => {
  it('names the phone once, in the order things were done', () => {
    expect(
      tell(
        did(time(19, 21), "Moved Nightjar's logo to the corner", 'a'),
        did(time(19, 20), 'Gave Nightjar a cork back', 'a'),
        did(time(19, 19), 'Started designing Nightjar', 'a'),
      ),
    ).toBe(
      'Yesterday evening you started designing Nightjar, gave it a cork back and moved its logo to the corner.',
    );
  });

  it.each([
    ['Changed the battery of Nightjar', 'changed its battery'],
    ['Changed the edges of the screen of Nightjar', 'changed the edges of its screen'],
    ['Made the logo on Nightjar easier to see', 'made its logo easier to see'],
    ['Changed the size of the Nightjar box', 'changed the size of its box'],
    ['Chose how Nightjar unlocks: code only', 'chose how it unlocks (code only)'],
    ['Moved the camera of Nightjar to the left', 'moved its camera to the left'],
  ])('turns "%s" into "%s"', (note, words) => {
    const diary = [did(time(19, 21), note, 'a'), did(time(19, 20), 'Opened Nightjar', 'a')];
    expect(tell(...diary)).toBe(`Yesterday evening you opened Nightjar and ${words}.`);
  });

  it('keeps two phones apart and leaves out the rest', () => {
    expect(
      tell(
        did(time(19, 22), 'Gave Nightjar a cork back', 'a'),
        did(time(19, 21), 'Gave Pebble (2) a pump', 'b'),
        did(time(18, 9), 'Founded Harbour Light'),
      ),
    ).toBe(
      'Yesterday evening you gave Nightjar a cork back. Before that you gave Pebble (2) a pump.',
    );
  });

  it('shortens a long day', () => {
    const things = ['A', 'B', 'C', 'D', 'E'].map((t, i) => did(time(18, 9 + i), `Did ${t}`, 'a'));
    expect(tell(...things)).toBe('On Monday you did C, did D and did E, among other things.');
  });

  it('does not take part of a word for a name', () => {
    const one = newPhone({ id: 'c', name: 'One' });
    const diary = [did(time(19, 9), 'Put One in One box', 'c'), did(time(19, 8), 'Chose One', 'c')];
    diary.push(did(time(19, 7), 'Gave Oneness a try', 'c'));
    expect(summary(recap(diary, now, now), [one])).toBe(
      'Yesterday morning you gave Oneness a try, chose One and put it in One box.',
    );
  });

  it('ignores what happened after the last visit', () => {
    const diary = [did(time(20, 15), 'Did something new', 'a'), did(time(19, 9), 'Did it', 'a')];
    expect(recap(diary, time(20, 10), now).flatMap((g) => g.things)).toEqual(['Did it']);
  });
});

describe('coming home', () => {
  const diary = [did(time(19, 9), 'Gave Nightjar a pen', 'a')];

  it('greets by the time of day', () => {
    expect(greeting('Polly', now)).toBe('Good afternoon, Polly');
    expect(greeting('Polly', time(20, 8))).toBe('Good morning, Polly');
  });

  it('tells what was done last, after a break', () => {
    const last = lately(diary, designs, time(19, 10), now);
    expect(last?.text).toBe('Yesterday morning you gave Nightjar a pen.');
    expect(last?.groups).toHaveLength(1);
  });

  it('has nothing to tell a new player, or one who was away for a minute', () => {
    expect(lately(diary, designs, 0, now)).toBeNull();
    expect(lately(diary, designs, now - 60_000, now)).toBeNull();
    expect(lately([], designs, time(19, 10), now)).toBeNull();
  });
});

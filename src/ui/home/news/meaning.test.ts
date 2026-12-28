import { expect, it } from 'vitest';
import { arrivalOf, opened } from '../../../business';
import { headlineKeys } from '../../../business/news';
import { dayOn } from './testing';
import { blankPhone } from '../blank';
import { meaningOf } from './meaning';

it('tells what every first would do to an ordinary phone, by the rules of the lab', () => {
  for (const key of headlineKeys.filter((k) => !k.startsWith('boxStyle/'))) {
    const { arrival, business } = dayOn(key);
    const meaning = meaningOf(arrival, [], business)!;
    expect(meaning, key).not.toBeNull();
    expect(meaning.lines.at(-1)!.label).toBe('To make one');
    expect(meaning.lines.length).toBeLessThanOrEqual(3);
    expect(meaning.says).toMatch(/\.$/);
  }
});

it('tries it in the phone the player is drawing', () => {
  const { arrival, business } = dayOn('lenses/ultra8');
  const own = {
    ...blankPhone(arrival.year, '01-01'),
    id: 'a',
    name: 'Kite',
    stage: 'draft' as const,
  };
  expect(meaningOf(arrival, [own], business)!.where).toBe('in Kite');
  // One that was signed is not touched.
  expect(meaningOf(arrival, [{ ...own, stage: 'locked' }], business)!.where).toMatch(/middling/);
});

it('has nothing to say about a rival', () => {
  expect(meaningOf({ ...arrivalOf('selwick/2', 2008)! }, [], opened(2008, 1))).toBeNull();
});

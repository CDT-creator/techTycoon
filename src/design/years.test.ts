import { expect, it } from 'vitest';
import { launchDay } from './years';

it('names the right weekday in every year', () => {
  expect(launchDay(2007)).toBe('Monday 2 April');
  expect(launchDay(2020)).toBe('Thursday 2 April');
  expect(launchDay(2026)).toBe('Thursday 2 April');
});

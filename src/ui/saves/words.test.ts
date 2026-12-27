import { expect, it } from 'vitest';
import { moment } from './words';

const now = new Date(2026, 4, 3, 18, 5).getTime();
const MINUTE = 60_000;

it('says how long ago a fresh save was made, and the time of an older one', () => {
  expect(moment(now, now)).toBe('Just now');
  // Clocks of two devices never quite agree.
  expect(moment(now + 5000, now)).toBe('Just now');
  expect(moment(now - 1 * MINUTE, now)).toBe('One minute ago');
  expect(moment(now - 2 * MINUTE, now)).toBe('Two minutes ago');
  expect(moment(now - 41 * MINUTE, now)).toBe('41 minutes ago');
  expect(moment(now - 60 * MINUTE, now)).toBe('Earlier today, 17:05');
});

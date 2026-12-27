import { describe, expect, it } from 'vitest';
import { fits } from './turn';

describe('room queries', () => {
  const sideways = { width: 844, height: 390 };
  it('reads widths, heights and shapes', () => {
    expect(fits('(min-width: 640px) and (min-aspect-ratio: 1/1)', sideways)).toBe(true);
    expect(fits('(min-width: 900px) and (min-height: 600px)', sideways)).toBe(false);
    expect(fits('(max-height: 700px)', sideways)).toBe(true);
  });
});

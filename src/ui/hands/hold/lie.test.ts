import { describe, expect, it } from 'vitest';
import { klasses, template } from '../../../design/templates';
import { YEARS } from '../../../design/years';
import { feelOf } from './feel';
import { dotIn, holeShare, homeKeys, lieIn } from './lie';

/** The rooms between the rims on the screens that people hold. */
const ROOMS = [
  { width: 765, height: 326, ratio: 2.6 },
  { width: 680, height: 384, ratio: 3 },
  { width: 576, height: 334, ratio: 2 },
  { width: 855, height: 594, ratio: 1.28 },
];
const phones = YEARS.flatMap((year) => klasses.map((klass) => template(year, klass)));

describe('a phone that lies on its side', () => {
  it('is as large as there is room for, and never larger', () => {
    for (const room of ROOMS)
      for (const phone of phones) {
        const { scale, screen } = lieIn(phone, feelOf(phone).across, room);
        const [wide, tall] = [phone.body.height * scale, phone.body.width * scale];
        expect(wide).toBeLessThanOrEqual(room.width * 1.03);
        expect(tall).toBeLessThanOrEqual(room.height * 1.03);
        expect(Math.max(wide / room.width, tall / room.height)).toBeGreaterThan(0.75);
        // The screen lies inside its own body.
        expect(screen.left).toBeGreaterThan(-wide / 2);
        expect(screen.left + screen.width).toBeLessThan(wide / 2);
        expect(screen.top).toBeGreaterThan(-tall / 2);
        expect(screen.top + screen.height).toBeLessThan(tall / 2);
      }
  });

  it('is drawn with its own pixels, and never with more than can be seen', () => {
    for (const room of ROOMS)
      for (const phone of phones) {
        const { across } = feelOf(phone);
        const lies = lieIn(phone, across, room);
        const { pixels, screen } = lies;
        expect(pixels.across).toBeLessThanOrEqual(across);
        expect(pixels.across).toBeLessThanOrEqual(Math.ceil(screen.height * room.ratio));
        expect(dotIn(lies, pixels, room.ratio)).toBeGreaterThan(0.99);
      }
  });

  it('shows the dots of 2007 as squares of one size', () => {
    const phone = template(2007, 'middle');
    const lies = lieIn(phone, 320, ROOMS[0]!);
    expect(lies.pixels.across).toBe(320);
    expect(dotIn(lies, lies.pixels, ROOMS[0]!.ratio)).toBeCloseTo(2);
  });

  it('knows its way home, by a key or by a hole to keep clear of', () => {
    expect(homeKeys(template(2007, 'middle')).map((k) => k.kind)).toEqual(['end']);
    expect(homeKeys(template(2012, 'middle')).map((k) => k.kind)).toEqual(['pill']);
    expect(homeKeys(template(2024, 'middle'))).toEqual([]);
    expect(holeShare(template(2007, 'middle'))).toBe(0);
    const hole = holeShare(template(2024, 'middle'));
    expect(hole).toBeGreaterThan(0.02);
    expect(hole).toBeLessThan(0.12);
  });
});

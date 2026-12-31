import { describe, expect, it } from 'vitest';
import { klasses, template } from '../../../design/templates';
import { YEARS } from '../../../design/years';
import { feelOf } from './feel';
import { dotIn, holeShare, homeKeys, pixelsOf, standIn } from './stand';

/** The rooms between the strips on phones held upright, beside the rims on wide ones, and on a computer. */
const ROOMS = [
  { width: 404, height: 690, ratio: 2.6 },
  { width: 352, height: 560, ratio: 3 },
  { width: 765, height: 326, ratio: 2.6 },
  { width: 855, height: 594, ratio: 1.28 },
];
const phones = YEARS.flatMap((year) => klasses.map((klass) => template(year, klass)));

describe('a phone that stands on the glass', () => {
  it('is as large as there is room for, and never larger', () => {
    for (const room of ROOMS)
      for (const phone of phones) {
        const { scale, screen } = standIn(phone, feelOf(phone).across, room);
        const [wide, tall] = [phone.body.width * scale, phone.body.height * scale];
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
        const stands = standIn(phone, across, room);
        const pixels = pixelsOf(phone, across, stands, room.ratio);
        expect(pixels.across).toBeLessThanOrEqual(across);
        expect(pixels.across).toBeLessThanOrEqual(Math.ceil(stands.screen.width * room.ratio));
        expect(pixels.along).toBeGreaterThan(pixels.across);
        expect(dotIn(stands, pixels, room.ratio)).toBeGreaterThan(0.99);
      }
  });

  it('shows the dots of 2007 as squares of one size', () => {
    const phone = template(2007, 'middle');
    const stands = standIn(phone, 320, ROOMS[0]!);
    const pixels = pixelsOf(phone, 320, stands, ROOMS[0]!.ratio);
    expect(pixels.across).toBe(320);
    const dot = dotIn(stands, pixels, ROOMS[0]!.ratio);
    expect(dot).toBeCloseTo(Math.round(dot));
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

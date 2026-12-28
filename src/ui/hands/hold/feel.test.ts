import { describe, expect, it } from 'vitest';
import { klasses, template } from '../../../design/templates';
import type { PhoneDesign } from '../../../design/types';
import { YEARS } from '../../../design/years';
import { degreesAt, feelOf, paceAt, warmthAfter } from './feel';

const middle = (year: number) => template(year, 'middle');
const withInside = (d: PhoneDesign, inside: Partial<PhoneDesign['inside']>) => ({
  ...d,
  inside: { ...d.inside, ...inside },
});

describe('a phone in the hand', () => {
  it('is coarse, slow and late in 2007, and nothing of the kind today', () => {
    const [then, now] = [2007, 2026].map((year) => feelOf(middle(year))) as [Feel, Feel];
    expect(then.frames).toBeLessThan(25);
    expect(then.delay).toBeGreaterThan(150);
    expect(then.opens).toBeGreaterThan(1200);
    expect(then.across).toBe(320);
    expect(then.colours).toMatchObject({ few: true });
    expect(now.frames).toBe(120);
    expect(now.delay).toBeLessThan(30);
    expect(now.opens).toBeLessThan(110);
    expect(now.colours).toMatchObject({ few: false, black: 0 });
  });

  it('gets better in every way with every few years', () => {
    const years = YEARS.filter((y) => (y - 2007) % 3 === 0).map((y) => feelOf(middle(y)));
    years.slice(1).forEach((next, i) => {
      const last = years[i]!;
      expect(next.frames).toBeGreaterThanOrEqual(last.frames);
      expect(next.gameFrames).toBeGreaterThanOrEqual(last.gameFrames);
      expect(next.delay).toBeLessThan(last.delay);
      expect(next.opens).toBeLessThan(last.opens);
    });
  });

  it('follows the parts that were chosen', () => {
    const phone = middle(2018);
    const slow = feelOf(withInside(phone, { chip: 'minnow5' }));
    const quick = feelOf(withInside(phone, { chip: template(2018, 'top').inside.chip }));
    expect(slow.opens).toBeGreaterThan(quick.opens * 1.5);
    expect(slow.gameFrames).toBeLessThan(quick.gameFrames);
    const short = feelOf(withInside(phone, { ram: 1 }));
    expect(short.keeps).toBeLessThan(feelOf(phone).keeps);
    expect(short.opens).toBeGreaterThan(feelOf(phone).opens);
    const sharp = { ...phone, display: { ...phone.display, resolution: 'qhd' } };
    expect(feelOf(sharp).across).toBeGreaterThan(feelOf(phone).across);
  });

  it('never draws more pictures than its screen can show, nor fewer than an eye can bear', () => {
    for (const year of YEARS)
      for (const klass of klasses) {
        const phone = template(year, klass);
        const { frames, gameFrames } = feelOf(phone);
        expect(Math.max(frames, gameFrames)).toBeLessThanOrEqual(phone.display.refresh);
        expect(Math.min(frames, gameFrames)).toBeGreaterThanOrEqual(12);
      }
  });

  it('warms up, and slows down only when its cooling says so', () => {
    const { heat } = feelOf(template(2009, 'top'));
    expect(heat.held).toBeLessThan(1);
    expect(warmthAfter(0, heat)).toBe(0);
    expect(warmthAfter(60, heat)).toBeGreaterThan(0.99);
    expect(degreesAt(1, heat)).toBeCloseTo(heat.to);
    expect(paceAt(0.3, heat)).toBe(1);
    expect(paceAt(1, heat)).toBeCloseTo(heat.held);
    expect(paceAt(1, feelOf(middle(2018)).heat)).toBe(1);
  });
});
type Feel = ReturnType<typeof feelOf>;

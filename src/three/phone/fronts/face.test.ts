import { Color, SRGBColorSpace } from 'three';
import { describe, expect, it } from 'vitest';
import { newPhone } from '../../../design/defaults';
import type { Cutout } from '../../../design/types';
import { cloth } from './cloth';
import { dyeOn, roomOn, unitOf } from './face';
import { loom } from './loom';
import { margin } from './margin';
import { satin } from './satin';
import { slips } from './slips';
import { tape } from './tape';

const withHole = (cutout: Cutout, width = 74) => {
  const phone = newPhone();
  return roomOn({
    ...phone,
    body: { ...phone.body, width, height: width * 2.1, radius: 9 },
    display: { ...phone.display, cutout, bezelSide: 2, bezelTop: 2, bezelBottom: 2 },
  });
};

describe('room for a lock screen', () => {
  it('hangs the ribbon from a camera on the left, and from nothing else', () => {
    expect(withHole('punchLeft').eyelet).toBeGreaterThan(0.04);
    expect(withHole('punchLeft').eyelet).toBeLessThan(0.2);
    for (const other of ['none', 'notch', 'punchCentre', 'punchRight'] as const)
      expect(withHole(other).eyelet).toBeNull();
  });
  it('moves the battery in from a camera on the right', () => {
    expect(withHole('punchRight').corner.x).toBeLessThan(withHole('none').corner.x - 0.05);
  });
  it('stays the same while a phone is pulled a little wider', () => {
    expect(withHole('punchLeft', 74.5)).toEqual(withHole('punchLeft', 74));
  });
});

it('finds a dye that stands apart from every wallpaper colour', () => {
  const hueOf = (hex: string) =>
    new Color(hex).getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace).h * 360;
  for (let hue = 0; hue < 360; hue += 5)
    for (const light of [0.35, 0.55, 0.75]) {
      const wallpaper = new Color().setHSL(hue / 360, 0.65, light, SRGBColorSpace);
      const apart = Math.abs(hueOf(dyeOn(`#${wallpaper.getHexString()}`)) - hue);
      expect(Math.min(apart, 360 - apart), `hue ${hue}`).toBeGreaterThan(40);
    }
});

it('leaves room for a ring or a planet under the words, on tall and on squat screens', () => {
  // As wide as the time is in the typeface of the game.
  const c = {
    font: '',
    measureText: () => ({ width: 290 }),
  } as unknown as CanvasRenderingContext2D;
  const w = 100;
  for (const h of [130, 150, 178, 215])
    for (const [name, { low }] of Object.entries({ cloth, satin, tape, margin, slips, loom })) {
      const words = low({ c, w, h, u: unitOf(w, h) });
      expect(words, `${name} at ${h}`).toBeGreaterThan(h * 0.25);
      expect(words, `${name} at ${h}`).toBeLessThan(h * 0.75);
    }
});

it('hangs every ribbon inside the glass, with room left to pull it', () => {
  // Every letter as wide as a figure of the typeface, at the size that is set.
  const pen = {
    font: '',
    measureText: (words: string) => ({
      width: words.length * 0.58 * Number(/([\d.]+)px/.exec(pen.font)![1]),
    }),
  };
  const c = pen as unknown as CanvasRenderingContext2D;
  const w = 100;
  for (const h of [140, 178, 215])
    for (const [name, { hangs }] of Object.entries({ cloth, satin, tape, margin, slips, loom })) {
      const { middle, wide, end } = hangs({ c, w, h, u: unitOf(w, h), eyelet: null });
      expect(middle - wide / 2, name).toBeGreaterThan(0);
      expect(middle + wide / 2, name).toBeLessThan(w);
      expect(end, `${name} at ${h}`).toBeLessThan(h * 0.84);
    }
});

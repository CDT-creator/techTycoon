import { Color, SRGBColorSpace } from 'three';
import { describe, expect, it } from 'vitest';
import { newPhone } from '../../../design/defaults';
import type { Cutout } from '../../../design/types';
import { dyeOn, roomOn } from './face';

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

import { describe, expect, it } from 'vitest';
import { logoTrouble } from '../../design/logoCheck';
import { blankPhone } from '../../home/blank';
import { catalog } from '../../../design/catalog';
import { chartOf, lightOf, ROWS } from './brandChart';
import { colourways, wear, wears } from './brandColourways';

describe('the paint chart', () => {
  const chart = chartOf(catalog.colours);

  it('holds every named colour exactly once', () => {
    expect(chart.length).toBe(catalog.colours.length);
    expect(new Set(chart.map((c) => c.name))).toEqual(new Set(catalog.colours.map((c) => c.name)));
  });

  it('runs from pale to dark down every column', () => {
    for (let i = 0; i < chart.length; i++)
      if (i % ROWS) expect(lightOf(chart[i]!.hex)).toBeLessThanOrEqual(lightOf(chart[i - 1]!.hex));
  });
});

describe('colourways', () => {
  it('are all different, on every part that counts', () => {
    const looks = colourways.map(({ back, second, frame, keys }) => [back, second, frame, keys]);
    expect(new Set(looks.map(String)).size).toBe(colourways.length);
  });

  it('are worn after they have been put on, and change nothing but paint', () => {
    const phone = blankPhone(2020);
    for (const way of colourways) {
      const painted = wear(way)(phone);
      expect(wears(way, painted)).toBe(true);
      expect({
        ...painted,
        back: { ...painted.back, colour: phone.back.colour, colour2: phone.back.colour2 },
        frame: phone.frame,
        details: phone.details,
        brand: phone.brand,
        camera: { ...painted.camera, colour: phone.camera.colour, ring: phone.camera.ring },
      }).toEqual(phone);
      expect(painted.frame.material).toBe(phone.frame.material);
      expect(logoTrouble(painted)).toBeNull();
    }
  });
});

import { describe, expect, it } from 'vitest';
import { figures } from './engineering';
import { bandOf, type DialId, lessIsBetter, priceOf, valueOf, withValue } from './market';
import { rivals } from './presets';
import { klasses, template } from './templates';
import { YEARS } from './years';

const DIALS: DialId[] = [
  'width',
  'height',
  'thickness',
  'resolution',
  'refresh',
  'brightness',
  'borders',
  'bump',
  'ram',
  'storage',
  'battery',
  'charge',
  'wireless',
  'support',
];

describe.each(DIALS)('the band for %s', (dial) => {
  it('climbs from entry to top, or falls where less is better', () => {
    for (const year of YEARS) {
      const { entry, middle, top } = bandOf(dial, year);
      const [low, high] = lessIsBetter(dial) ? [top, entry] : [entry, top];
      expect(low, String(year)).toBeLessThanOrEqual(middle);
      expect(middle, String(year)).toBeLessThanOrEqual(high);
    }
  });

  it('stays close to the three phones it comes from', () => {
    for (const year of YEARS) {
      const band = bandOf(dial, year);
      for (const klass of klasses) {
        const own = valueOf(dial, template(year, klass));
        const slack = dial === 'thickness' ? 0.5 : dial === 'borders' ? 0 : own * 0.1;
        expect(Math.abs(band[klass] - own), `${klass} ${year}`).toBeLessThanOrEqual(slack);
      }
    }
  });

  it('names the rival on sale that is furthest ahead', () => {
    for (const year of YEARS) {
      const { leader } = bandOf(dial, year);
      const onSale = rivals.filter((r) => r.design.year <= year && r.design.year >= year - 2);
      if (!onSale.length) {
        expect(leader).toBeNull();
        continue;
      }
      const values = onSale.map((r) => valueOf(dial, r.design));
      expect(leader!.value).toBe(lessIsBetter(dial) ? Math.min(...values) : Math.max(...values));
      expect(valueOf(dial, leader!.phone)).toBe(leader!.value);
      expect(onSale.map((r) => r.company)).toContain(leader!.company);
    }
  });

  it('can be moved to any value of the band, and back', () => {
    const phone = template(2020, 'middle');
    const copy = structuredClone(phone);
    const { entry, middle, top, leader } = bandOf(dial, 2020);
    for (const value of [entry, middle, top, leader!.value]) {
      const moved = withValue(dial, value)(phone);
      expect(valueOf(dial, moved)).toBe(value);
      expect(withValue(dial, valueOf(dial, phone))(moved)).toEqual(phone);
    }
    expect(phone).toEqual(copy);
  });
});

describe('the example of the design document', () => {
  it('has a Cinderblock leading on battery in 2020, with a price for catching up', () => {
    const { leader } = bandOf('battery', 2020);
    expect(leader!.company.name).toBe('Cinderblock');
    expect(leader!.value).toBe(8000);
    const phone = template(2020, 'middle');
    const { cost, weight, hours, thicker } = priceOf(phone, withValue('battery', 8000)(phone));
    expect(cost).toBeGreaterThan(3);
    expect(cost).toBeLessThan(7);
    expect(weight).toBeGreaterThan(45);
    expect(weight).toBeLessThan(80);
    expect(hours).toBeGreaterThan(8);
    expect(thicker).toBeGreaterThan(1);
  });
});

describe('withValue', () => {
  const phone = template(2020, 'middle');

  it('stays on the steps and between the ends of a dial', () => {
    expect(withValue('battery', 99_999)(phone).inside.battery).toBe(10_000);
    expect(withValue('battery', 4123)(phone).inside.battery).toBe(4100);
    expect(withValue('ram', 7)(phone).inside.ram).toBe(6);
    expect(withValue('support', 9)(phone).software.support).toBe(4);
    expect(withValue('resolution', 1400)(phone).display.resolution).toBe('qhd');
  });

  it('moves all four borders together', () => {
    const { bezelSide, bezelTop, bezelBottom } = phone.display;
    const { display } = withValue('borders', bezelSide + 1)(phone);
    expect(display.bezelSide).toBeCloseTo(bezelSide + 1, 5);
    expect(display.bezelTop).toBeCloseTo(bezelTop + 1, 5);
    expect(display.bezelBottom).toBeCloseTo(bezelBottom + 1, 5);
  });
});

describe('priceOf', () => {
  it('is nothing for no change, and the exact difference otherwise', () => {
    const phone = template(2015, 'middle');
    expect(priceOf(phone, phone)).toEqual({ cost: 0, weight: 0, hours: 0, thicker: 0 });
    const bigger = withValue('storage', 128)(phone);
    expect(priceOf(phone, bigger).cost).toBeCloseTo(
      figures(bigger).cost.total - figures(phone).cost.total,
      2,
    );
  });
});

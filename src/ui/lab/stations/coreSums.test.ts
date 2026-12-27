import { describe, expect, it } from 'vitest';
import { catalog, pick } from '../../../design/catalog';
import { newPhone } from '../../../design/defaults';
import { figures } from '../../../design/engineering';
import { bandOf } from '../../../design/market';
import { patch } from '../../design/panel';
import { chipShelf, degrees, MAKERS, memoryLost, standingOf, whatFits, withChip } from './coreSums';

const phone = newPhone();
const chip = (id: string) => pick(catalog.chips, id);

describe('the shelf of chips', () => {
  const all = { year: 2015, klass: null, maker: null, chosen: 'glint1' } as const;
  it('starts with the cheapest and leaves out the old ones', () => {
    const { current, older } = chipShelf(all);
    const costs = current.map((c) => c.cost);
    expect(costs).toEqual(costs.toSorted((a, b) => a - b));
    expect(current.every((c) => c.year > 2011 && c.year <= 2015)).toBe(true);
    expect(older.length).toBeGreaterThan(0);
    expect(older.every((c) => c.year <= 2011)).toBe(true);
  });
  it('never puts the chip in use away for being old', () => {
    const { current, older } = chipShelf({ ...all, chosen: 'vela1' });
    expect(current.map((c) => c.id)).toContain('vela1');
    expect(older.map((c) => c.id)).not.toContain('vela1');
  });
  it('shows one class or one maker', () => {
    const { current } = chipShelf({ ...all, klass: 'flagship', maker: 'Halden' });
    expect(current.length).toBeGreaterThan(0);
    expect(current.every((c) => c.maker === 'Halden' && c.tier === 'flagship')).toBe(true);
  });
  it('tells of the next three years and no further', () => {
    const { later } = chipShelf(all);
    expect(later.length).toBeGreaterThan(0);
    expect(later.every((c) => c.year > 2015 && c.year <= 2018)).toBe(true);
  });
  it('knows every maker', () => {
    expect(new Set(catalog.chips.map((c) => c.maker))).toEqual(new Set(Object.keys(MAKERS)));
  });
});

describe('another chip', () => {
  const roomy = patch('inside', { ram: 12 })(phone);
  it('takes out the memory it cannot use, and says so first', () => {
    const minnow = chip('minnow6');
    expect(withChip(minnow)(roomy).inside).toMatchObject({ chip: 'minnow6', ram: 4 });
    expect(memoryLost(roomy.inside, minnow)).toContain('12\u00a0GB becomes 4\u00a0GB');
  });
  it('leaves the memory alone where it fits', () => {
    const anvil = chip('anvil8');
    expect(withChip(anvil)(roomy).inside.ram).toBe(12);
    expect(memoryLost(roomy.inside, anvil)).toBeUndefined();
  });
});

describe('what fits', () => {
  it('holds more in more storage', () => {
    const of = (storage: number) => whatFits(patch('inside', { storage })(phone));
    expect(of(256).photos).toBeGreaterThan(of(128).photos);
    expect(of(256).films).toBeGreaterThan(of(128).films);
  });
  it('agrees with what the catalogue says of 2 GB in 2007', () => {
    const { songs } = whatFits(patch('inside', { storage: 2 })({ ...phone, year: 2007 }));
    expect(songs).toBeGreaterThan(400);
    expect(songs).toBeLessThanOrEqual(500);
  });
  it('never promises less than nothing', () => {
    const tiny = whatFits(patch('inside', { storage: 0.5 })({ ...phone, year: 2026 }));
    expect(Object.values(tiny).every((n) => n >= 0)).toBe(true);
  });
});

it('reads the same temperature as the figures beside the phone', () => {
  const { skin } = figures(phone).heat;
  expect(degrees(skin)).toBe(`${Math.round(skin)}\u00a0°C`);
  expect(degrees(33.46)).toBe('34\u00a0°C');
});

describe('what an amount of memory is worth', () => {
  const says = (gb: number, year: number) => standingOf(gb, bandOf('ram', year), year);
  it('belongs to its year', () => {
    expect(says(4, 2015)).toMatch(/^More than the dearest/);
    expect(says(4, 2016)).toMatch(/ordinary phone of 2016/);
    expect(says(4, 2022)).toMatch(/cheap phone of 2022/);
    expect(says(1, 2026)).toMatch(/^Less than even the cheapest/);
  });
});

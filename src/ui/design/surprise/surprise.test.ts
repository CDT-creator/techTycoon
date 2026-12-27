import { describe as group, expect, it } from 'vitest';
import { catalog, pick } from '../../../design/catalog';
import { buyers } from '../../../design/buyers';
import { newPhone } from '../../../design/defaults';
import { figures, limits, typical } from '../../../design/engineering';
import type { BuyerId } from '../../../design/types';
import { fitFor } from '../../lab/sheet/people';
import { logoTrouble } from '../logoCheck';
import { distance } from '../paint';
import { agree, seenInTheDark } from './look';
import { describe, surprise } from './index';

/** The same numbers every time for the same seed. */
function seeded(seed: number) {
  let a = seed * 2654435761;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const YEARS = Array.from({ length: 20 }, (_, i) => 2007 + i);
const SEEDS = Array.from({ length: 25 }, (_, i) => i + 1);

group.each(YEARS)('a surprise from %i', (year) => {
  const from = newPhone({ id: 'mine', name: 'Comet', tagline: 'Fast', year });
  const made = SEEDS.map((seed) => surprise(from, seeded(seed * 97 + year)));

  it('can always be built, in its own year', () => {
    for (const d of made) {
      expect(d.year).toBe(year);
      expect(figures(d).problems.filter((p) => p.level === 'stop')).toEqual([]);
    }
  });
  it('keeps who it is and the box it comes in', () => {
    for (const d of made) {
      expect(d).toMatchObject({ id: 'mine', name: 'Comet', tagline: 'Fast' });
      expect(d.box).toMatchObject({ message: from.box.message, colour: from.box.colour });
    }
  });
  it('is sensible to hold and to look at', () => {
    for (const d of made) {
      expect(d.body.thickness).toBeLessThanOrEqual(typical(year).thickness + 2.2);
      for (const key of ['width', 'height', 'thickness', 'radius'] as const) {
        expect(d.body[key]).toBeGreaterThanOrEqual(limits[key].min);
        expect(d.body[key]).toBeLessThanOrEqual(limits[key].max);
      }
      expect(pick(catalog.backs, d.back.material).finishes).toContain(d.back.finish);
      expect(pick(catalog.frames, d.frame.material).finishes).toContain(d.frame.finish);
      expect(distance(d.backdrop, d.back.colour)).toBeGreaterThan(80);
      expect(logoTrouble(d)).toBeNull();
    }
  });
  it('is not the same one again', () => {
    const looks = new Set(made.map((d) => `${d.back.material} ${d.back.colour} ${d.frame.colour}`));
    expect(looks.size).toBeGreaterThan(SEEDS.length * 0.6);
  });
});

group('aim', () => {
  const makeFor = (aim: BuyerId) =>
    SEEDS.map((seed) => surprise(newPhone({ aim, year: 2020 }), seeded(seed)));
  const made = new Map(buyers.map(({ id }) => [id, makeFor(id)]));
  const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;

  it.each(buyers.map((b) => b.id))('makes phones for %s that the others would not', (aim) => {
    const likedBy = (id: BuyerId) => mean(made.get(id)!.map((d) => fitFor(d, aim).value));
    expect(made.get(aim)!.every((d) => d.aim === aim)).toBe(true);
    // Students are easily pleased, so for them the price has to be right instead.
    if (aim === 'students')
      expect(mean(made.get(aim)!.map((d) => figures(d).cost.total))).toBeLessThan(
        mean(made.get('creators')!.map((d) => figures(d).cost.total)) * 0.75,
      );
    else expect(likedBy(aim)).toBeGreaterThan(likedBy('students'));
  });
  it('shows up in a dark room', () => {
    for (const d of [...made.values()].flat()) expect(seenInTheDark(d)).toBe(true);
  });
});

group('describe', () => {
  it('names the parts in a sentence', () => {
    const d = newPhone();
    expect(describe(d)).toBe('A glass back, an aluminium frame and two cameras.');
  });
});

group('agree', () => {
  it('lets quiet colours sit with anything', () => {
    expect(agree('#d6d8db', '#cc1224')).toBe(true);
    expect(agree('#cc1224', '#0b7a4d')).toBe(false);
    expect(agree('#ff7a45', '#fabb17')).toBe(true);
  });
});

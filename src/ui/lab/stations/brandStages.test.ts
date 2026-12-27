import { describe, expect, it } from 'vitest';
import { catalog } from '../../../design/catalog';
import { distance } from '../../design/paint';
import { deepen } from '../../usePhone';
import { stagesFor } from './brandStages';

const wallOf = ({ hex }: { hex: `#${string}` }) => deepen(hex).wall;

describe('stages', () => {
  it('offer walls that can be told apart, whatever the back', () => {
    for (const { hex } of catalog.colours) {
      const walls = stagesFor(hex, []).map(wallOf);
      expect(walls.length).toBeGreaterThan(14);
      walls.forEach((a, i) =>
        walls.slice(i + 1).forEach((b) => expect(distance(a, b)).toBeGreaterThanOrEqual(12)),
      );
    }
  });
  it('begin with deep ones for a pale phone, and with ones a black phone is seen on', () => {
    const names = stagesFor('#ffffff', [])
      .slice(0, 6)
      .map((s) => s.name);
    expect(names).toContain('Claret');
    expect(names).not.toContain('Studio white');
    for (const stage of stagesFor('#0c0c0e', []).slice(0, 4))
      expect(distance(wallOf(stage), '#0c0c0e')).toBeGreaterThan(60);
  });
  it('always hold the one in use, once', () => {
    const [first, ...rest] = stagesFor('#ffffff', ['#123456', '#123456']);
    expect(first).toEqual({ hex: '#123456', name: 'Your own' });
    expect(rest.some((s) => s.hex === '#123456')).toBe(false);
    const hexes = stagesFor('#ffffff', ['#7c1a33']).map((s) => s.hex);
    expect(hexes.filter((h) => h === '#7c1a33')).toHaveLength(1);
  });
});

import { describe, expect, it } from 'vitest';
import { newPhone } from '../../design/defaults';
import { figures } from '../../design/engineering';
import { pack } from './packing';

const { space } = figures(newPhone());
const area = (blocks: ReturnType<typeof pack>) =>
  blocks.reduce((sum, b) => sum + b.width * b.height, 0);

describe('pack', () => {
  const blocks = pack(space, 150, 72);

  it('gives every part its true share of the space', () => {
    expect(blocks).toHaveLength(space.lines.length);
    for (const b of blocks)
      expect((b.width * b.height) / (150 * 72)).toBeCloseTo(b.volume / space.total, 5);
    expect(area(blocks) / (150 * 72)).toBeCloseTo(space.used / space.total, 3);
  });
  it('never lets two parts overlap', () => {
    for (const a of blocks)
      for (const b of blocks) {
        if (a === b) continue;
        const apart =
          a.x + a.width <= b.x + 1e-6 ||
          b.x + b.width <= a.x + 1e-6 ||
          a.y + a.height <= b.y + 1e-6 ||
          b.y + b.height <= a.y + 1e-6;
        expect(apart).toBe(true);
      }
  });
  it('runs past the end when there is too much', () => {
    const tight = pack({ ...space, total: space.used / 1.25 }, 150, 72);
    expect(Math.max(...tight.map((b) => b.x + b.width)) / 150).toBeCloseTo(1.25, 3);
  });
  it('copes with a body that has no room at all', () => {
    for (const b of pack({ ...space, total: 0 }, 150, 72))
      expect(Number.isFinite(b.x + b.width + b.height)).toBe(true);
  });
});

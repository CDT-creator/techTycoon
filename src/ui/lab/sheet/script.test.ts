import { describe, expect, it } from 'vitest';
import { boundsOf, inkOf, smooth } from './strokes';
import { signatureOf } from './script';

describe('signature', () => {
  it.each(['Elon Tusk', 'zoë', 'Jean-Luc', '李雷', '', '  ', 'X Æ 12'])('writes %j', (name) => {
    const strokes = signatureOf(name);
    expect(strokes.length).toBeGreaterThan(1);
    expect(strokes.flat().every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))).toBe(true);
    const { width, height } = boundsOf(strokes);
    expect(width).toBeGreaterThan(5);
    expect(height).toBeGreaterThan(5);
  });
  it('does not mind accents, and writes longer names longer', () => {
    expect(signatureOf('Zoë')).toEqual(signatureOf('Zoe'));
    expect(boundsOf(signatureOf('Bartholomew')).width).toBeGreaterThan(
      boundsOf(signatureOf('Tim')).width * 1.6,
    );
  });
});

describe('ink', () => {
  const line = [
    { x: 0, y: 0 },
    { x: 10, y: 8 },
    { x: 20, y: 0 },
  ];
  it('passes through every point it is given', () => {
    const curve = smooth(line, 1);
    for (const p of line)
      expect(Math.min(...curve.map((q) => Math.hypot(p.x - q.x, p.y - q.y)))).toBeLessThan(1e-9);
  });
  it('shows as much as has been written', () => {
    const count = (shown: number) =>
      inkOf([smooth(line, 1)], 3, shown).reduce((n, p) => n + p.d.split('M').length - 1, 0);
    expect(count(0)).toBe(0);
    expect(count(0.5)).toBeLessThan(count(1));
  });
  it('makes a full stop out of a tap', () => {
    expect(inkOf([[{ x: 4, y: 5 }]], 3)).toEqual([{ d: 'M4 5h0.01', width: 3 }]);
  });
});

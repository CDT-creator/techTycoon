import { describe, expect, it } from 'vitest';
import { newPhone } from '../../../design/defaults';
import { repairDesign } from '../../../state/save';
import type { Stroke } from './strokes';
import { type Drawing, isName, packInk, unpackInk } from './signature';

const wave = (from: number, to: number, high = 20): Stroke =>
  Array.from({ length: 60 }, (_, i) => ({
    x: from + ((to - from) * i) / 59,
    y: 70 + Math.sin(i / 3) * high,
  }));
const drawing: Drawing = { width: 331, height: 149, strokes: [wave(30, 240), [{ x: 90, y: 40 }]] };
/** How far a point is from the nearest one of a line. */
const off = (p: { x: number; y: number }, line: Stroke) =>
  Math.min(...line.map((q) => Math.hypot(p.x - q.x, p.y - q.y)));

describe('a name', () => {
  it('is more than a dot or a line down the page', () => {
    expect(isName([])).toBe(false);
    expect(isName([[{ x: 90, y: 40 }]])).toBe(false);
    expect(
      isName([
        [
          { x: 90, y: 0 },
          { x: 92, y: 150 },
        ],
      ]),
    ).toBe(false);
    expect(isName([wave(30, 100)])).toBe(true);
  });
});

describe('a signature in a save', () => {
  it('comes back as it was drawn, within a hair', () => {
    const back = unpackInk(packInk(drawing))!;
    expect([back.width, back.height, back.strokes.length]).toEqual([331, 149, 2]);
    for (const p of drawing.strokes[0]!) expect(off(p, back.strokes[0]!)).toBeLessThan(5);
    expect(back.strokes[1]).toEqual([{ x: 90, y: 40 }]);
  });
  it('stays short however long somebody scribbles', () => {
    const scribble = { ...drawing, strokes: Array.from({ length: 30 }, () => wave(0, 330, 74)) };
    const word = packInk(scribble);
    expect(word.length).toBeLessThanOrEqual(1200);
    expect(unpackInk(word)!.strokes).toHaveLength(30);
  });
  it('is not guessed at when the word is damaged', () => {
    for (const word of [undefined, '', 'x', '((((', '~~~~ ~~~~', packInk(drawing).repeat(30)])
      expect(unpackInk(word)).toBeNull();
  });
  it('is still there when the game is opened again', () => {
    const d = newPhone({ stage: 'locked', signature: packInk(drawing) });
    const back = repairDesign(JSON.parse(JSON.stringify(d)))!;
    expect(unpackInk(back.signature)).toEqual(unpackInk(d.signature));
  });
});

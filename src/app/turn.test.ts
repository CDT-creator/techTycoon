import { describe, expect, it } from 'vitest';
import { fits, isUpright, point, roomIn, setRoom, transformOf } from './turn';
import { keyboardUp } from './window';

const sideways = { width: 844, height: 390 };
const upright = { width: 390, height: 844 };

describe('room queries', () => {
  it('reads widths, heights and shapes', () => {
    expect(fits('(min-width: 640px) and (min-aspect-ratio: 1/1)', sideways)).toBe(true);
    expect(fits('(min-width: 900px) and (min-height: 600px)', sideways)).toBe(false);
    expect(fits('(max-height: 700px)', sideways)).toBe(true);
  });
});

describe('the room for the game', () => {
  it('is the window itself on a phone held sideways', () => {
    const room = roomIn(sideways, false);
    expect(room).toEqual({ ...sideways, turned: false, scale: 1 });
    expect(transformOf(room)).toBeUndefined();
  });
  it('changes places with the window when the game is turned', () => {
    const room = roomIn(upright, true);
    expect(room).toEqual({ ...sideways, turned: true, scale: 1 });
    expect(transformOf(room)).toBe('translateX(390px) rotate(90deg) scale(1)');
  });
  it('finds a finger in the game, however the game is drawn', () => {
    setRoom(roomIn(upright, true));
    // The top right corner of the glass is the top left one of the game.
    expect(point({ clientX: 390, clientY: 0 })).toEqual({ x: 0, y: 0 });
    expect(point({ clientX: 300, clientY: 500 })).toEqual({ x: 500, y: 90 });
    setRoom(roomIn(sideways, false));
    expect(point({ clientX: 300, clientY: 90 })).toEqual({ x: 300, y: 90 });
  });
  it('is drawn larger on a computer, up to a point', () => {
    const laptop = roomIn({ width: 1280, height: 720 }, false);
    expect(laptop.scale).toBeCloseTo(1.2, 2);
    expect(laptop.width * laptop.scale).toBeCloseTo(1280);
    expect(laptop.height * laptop.scale).toBeCloseTo(720);
    expect(roomIn({ width: 3840, height: 2160 }, false).scale).toBe(1.6);
    // Wide but low: a phone, however many pixels it has across.
    expect(roomIn({ width: 1200, height: 500 }, false).scale).toBe(1);
  });
});

describe('a keyboard on the screen', () => {
  it('does not turn a phone round', () => {
    const left = { width: 390, height: 380 };
    expect(isUpright(upright)).toBe(true);
    expect(isUpright(left)).toBe(false);
    expect(keyboardUp(left, upright, true)).toBe(true);
  });
  it('is not seen where nobody writes, or where the phone was turned', () => {
    expect(keyboardUp({ width: 844, height: 180 }, sideways, false)).toBe(false);
    expect(keyboardUp({ width: 844, height: 180 }, upright, true)).toBe(false);
    expect(keyboardUp(sideways, sideways, true)).toBe(false);
  });
});

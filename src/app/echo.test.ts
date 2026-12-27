// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { isSecondTap, listenForEchoes } from './echo';

const first = { at: 1000, x: 700, y: 360 };
it('takes two quick taps on one spot for one gesture', () => {
  expect(isSecondTap(first, { at: 1120, x: 704, y: 358 })).toBe(true);
  expect(isSecondTap(first, { at: 1250, x: 700, y: 360 })).toBe(true);
  expect(isSecondTap(first, { at: 1700, x: 700, y: 360 })).toBe(false);
  expect(isSecondTap(first, { at: 1120, x: 600, y: 360 })).toBe(false);
  expect(isSecondTap(null, first)).toBe(false);
});

let stop: () => void;
const pressed: string[] = [];
/** The page under the finger: one button, replaced or renamed by what it does. */
function put(words: string, onClick?: () => void) {
  const button = document.createElement('button');
  button.textContent = words;
  button.addEventListener('click', () => {
    pressed.push(words);
    onClick?.();
  });
  document.body.replaceChildren(button);
  document.elementsFromPoint = () => [button];
}
function touch(at: number, slide = 0) {
  const send = (type: string, ms: number, x: number) => {
    const target = document.querySelector('button')!;
    const e = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, detail: 1 });
    Object.defineProperty(e, 'timeStamp', { value: ms });
    target.dispatchEvent(e);
  };
  send('pointerdown', at, 100);
  send('pointerup', at + 60, 100 + slide);
  if (!slide) send('click', at + 60, 100);
}
beforeEach(() => {
  pressed.length = 0;
  stop = listenForEchoes(window);
});
afterEach(() => {
  stop();
  vi.restoreAllMocks();
});

it('lets the second tap by when the first has brought something new', () => {
  put('Next', () => put('Titanium'));
  touch(1000);
  touch(1180);
  expect(pressed).toEqual(['Next']);
  // Once the player has seen it, it can be pressed.
  touch(1700);
  expect(pressed).toEqual(['Next', 'Titanium']);
});

it('lets it by when the same button says something else', () => {
  put('Continue');
  const button = document.querySelector('button')!;
  button.addEventListener('click', () => (button.textContent = 'Open for business'));
  touch(1000);
  touch(1180);
  expect(pressed).toEqual(['Continue']);
});

it('never holds up a button that is pressed again and again', () => {
  put('Undo');
  [1000, 1150, 1300, 1450].forEach((at) => touch(at));
  expect(pressed).toHaveLength(4);
});

it('does not take a swipe for a tap', () => {
  put('A card in a list');
  touch(1000, -80);
  put('The card that came up');
  touch(1200);
  expect(pressed).toEqual(['The card that came up']);
});

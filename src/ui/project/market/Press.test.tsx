// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Press } from './Press';

vi.mock('../../../audio', () => ({ sound: () => undefined }));

const HOLD = 1000;
const signed: string[] = [];
let root: Root;
const button = () => document.querySelector('button')!;
const show = (terms: string, hold = HOLD) =>
  act(() =>
    root.render(
      <Press hold={hold} terms={terms} onDone={() => void signed.push(terms)}>
        {terms}
      </Press>,
    ),
  );
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  signed.length = 0;
  root = createRoot(document.body.appendChild(document.createElement('div')));
  show('3,600');
  // Nothing has a size here, so the button gets one.
  button().getBoundingClientRect = () => new DOMRect(100, 100, 200, 40);
});
afterEach(() => {
  act(() => root.unmount());
  document.body.replaceChildren();
  vi.useRealTimers();
});

const send = (type: string, { x = 200, y = 120, pointerId = 1 } = {}) =>
  act(
    () =>
      void button().dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          clientX: x,
          clientY: y,
          pointerId,
          detail: type === 'click' ? 1 : 0,
        }),
      ),
  );
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

it('signs once it has been held to its end, and only once', () => {
  send('pointerdown');
  wait(HOLD - 10);
  expect(signed).toEqual([]);
  wait(20);
  expect(signed).toEqual(['3,600']);
  send('pointerdown');
  wait(HOLD * 2);
  expect(signed).toHaveLength(1);
});

it('lets go when the finger slides off it, and stays held while it only rolls', () => {
  send('pointerdown');
  send('pointermove', { x: 280, y: 130 });
  wait(HOLD / 2);
  send('pointermove', { x: 280, y: 150 });
  wait(HOLD * 2);
  expect(signed).toEqual([]);
});

it('listens to the finger that holds it, and to no other', () => {
  send('pointerdown');
  send('pointerdown', { pointerId: 2 });
  send('pointerup', { pointerId: 2 });
  wait(HOLD * 2);
  expect(signed).toEqual(['3,600']);
});

it('asks anew when what is agreed to has changed', () => {
  send('pointerdown');
  wait(HOLD / 2);
  show('11,900');
  wait(HOLD * 2);
  expect(signed).toEqual([]);
  send('pointerup');
  send('pointerdown');
  wait(HOLD * 2);
  expect(signed).toEqual(['11,900']);
});

it('takes no lift for a tap when the order became small under the finger', () => {
  send('pointerdown');
  show('1,000', 0);
  send('pointerup');
  send('click');
  expect(signed).toEqual([]);
  send('pointerdown');
  send('click');
  expect(signed).toEqual(['1,000']);
});

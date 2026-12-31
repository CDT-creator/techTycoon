// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useHold } from './useHold';

const log: string[] = [];
const tap = () => void log.push('tap');
const hold = () => void log.push('hold');

function Picture({ again }: { again: boolean }) {
  const { holding, ...on } = useHold(tap, again ? hold : null);
  return <button data-holding={holding || undefined} {...on} />;
}

let root: Root;
const picture = () => document.querySelector('button')!;
const show = (again: boolean) => act(() => root.render(<Picture again={again} />));
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  log.length = 0;
  root = createRoot(document.body.appendChild(document.createElement('div')));
});
afterEach(() => {
  act(() => root.unmount());
  document.body.replaceChildren();
  vi.useRealTimers();
});

/** An event as a finger makes it. A click of a key has no detail. */
const event = (type: string, pointerId = 1) =>
  new PointerEvent(type, { bubbles: true, pointerId, detail: type === 'click' ? 1 : 0 });
const send = (type: string, finger?: number) =>
  act(() => void picture().dispatchEvent(event(type, finger)));
/** As the browser tells it: the finger down, up again, and then a click. */
function press(ms: number) {
  send('pointerdown');
  act(() => void vi.advanceTimersByTime(ms));
  send('pointerup');
  send('click');
}

it('goes on with a tap, and skips with a long press', () => {
  show(true);
  press(80);
  expect(log).toEqual(['tap']);
  press(900);
  expect(log).toEqual(['tap', 'hold']);
  act(() => void vi.advanceTimersByTime(500));
  press(80);
  expect(log).toEqual(['tap', 'hold', 'tap']);
});

it('does not press what comes up under the finger', () => {
  show(true);
  const next = document.body.appendChild(document.createElement('button'));
  next.addEventListener('click', () => log.push('next'));
  send('pointerdown');
  act(() => void vi.advanceTimersByTime(900));
  // The picture is gone by now, and the lift finds the button of the page after it.
  next.dispatchEvent(event('pointerup'));
  next.dispatchEvent(event('click'));
  expect(log).toEqual(['hold']);
  next.dispatchEvent(event('pointerdown'));
  next.dispatchEvent(event('click'));
  expect(log).toEqual(['hold', 'next']);
});

it('takes no two short touches for a long one, and hears the next tap', () => {
  show(true);
  send('pointerdown', 1);
  act(() => void vi.advanceTimersByTime(100));
  send('pointerdown', 2);
  act(() => void vi.advanceTimersByTime(100));
  send('pointerup', 1);
  send('pointerup', 2);
  act(() => void vi.advanceTimersByTime(2000));
  expect(log).toEqual([]);
  press(80);
  expect(log).toEqual(['tap']);
});

it('shows that something is about to happen, but not when it cannot', () => {
  show(true);
  send('pointerdown');
  expect(picture().dataset.holding).toBe('true');
  send('pointerup');
  expect(picture().dataset.holding).toBeUndefined();
});

it('takes any press for a tap at the first launch', () => {
  show(false);
  press(2000);
  expect(log).toEqual(['tap']);
});

it('answers a key as well', () => {
  show(true);
  send('click');
  expect(log).toEqual(['tap']);
});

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

const send = (type: string) =>
  act(() => void picture().dispatchEvent(new MouseEvent(type, { bubbles: true })));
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
  next.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }));
  next.click();
  expect(log).toEqual(['hold']);
  act(() => void vi.advanceTimersByTime(500));
  next.click();
  expect(log).toEqual(['hold', 'next']);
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

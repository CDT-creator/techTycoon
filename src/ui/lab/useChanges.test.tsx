// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useChanges } from './useChanges';

const Figure = ({ hours }: { hours: number }) => <p>{useChanges([hours])[0]!.toFixed(1)}</p>;

let root: Root;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  root = createRoot(document.body.appendChild(document.createElement('div')));
});
afterEach(() => {
  act(() => root.unmount());
  document.body.replaceChildren();
  vi.useRealTimers();
});
/** Shows the figure after some milliseconds, and reads the difference beside it. */
const after = (ms: number, hours: number) => {
  act(() => void vi.advanceTimersByTime(ms));
  act(() => root.render(<Figure hours={hours} />));
  return document.querySelector('p')!.textContent;
};
const finger = (type: 'pointerdown' | 'pointerup') =>
  document.dispatchEvent(Object.assign(new Event(type), { isPrimary: true, pointerId: 1 }));

it('counts from where the finger was put down, however long it lies still', () => {
  after(0, 10);
  finger('pointerdown');
  expect(after(200, 9)).toBe('-1.0');
  expect(after(5000, 8)).toBe('-2.0');
  finger('pointerup');
  act(() => void vi.advanceTimersByTime(5000));
  finger('pointerdown');
  expect(after(200, 7)).toBe('-1.0');
  finger('pointerup');
});

it('counts quick taps on a button as one movement, and slow ones apart', () => {
  after(5000, 10);
  expect(after(2000, 9)).toBe('-1.0');
  expect(after(300, 8)).toBe('-2.0');
  expect(after(2000, 7)).toBe('-1.0');
});

// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { PeekContext } from './peek';
import { recent } from './recent';
import { SwatchGrid } from './SwatchGrid';

const COLOURS = [
  { name: 'Ink', hex: '#17181a' },
  { name: 'Cherry', hex: '#8c1329' },
] as const;
const log: string[] = [];
const peek = { show: (action: () => void) => action(), stop: () => void log.push('stopped') };
const onChange = (hex: string) => void log.push(hex);

let root: Root;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  log.length = 0;
  root = createRoot(document.body.appendChild(document.createElement('div')));
  act(() =>
    root.render(
      <PeekContext value={peek}>
        <SwatchGrid label="Housing" colours={COLOURS} value="#17181a" onChange={onChange} />
      </PeekContext>,
    ),
  );
});
afterEach(() => {
  act(() => root.unmount());
  document.body.replaceChildren();
  vi.useRealTimers();
});

const press = (ms: number) => {
  const cherry = document.querySelector('[aria-label="Cherry"]')!;
  const send = (type: string) =>
    act(() => {
      const e = Object.assign(new MouseEvent(type, { bubbles: true }), { pointerType: 'touch' });
      cherry.dispatchEvent(e);
    });
  send('pointerdown');
  act(() => void vi.advanceTimersByTime(ms));
  send('pointerup');
  send('click');
};

it('tries a colour while a finger rests on it, and does not count it as used', () => {
  press(700);
  expect(log).toEqual(['#8c1329', 'stopped']);
  expect(recent.list()).not.toContain('#8c1329');
});

it('takes a colour on a tap, and remembers it', () => {
  press(60);
  expect(log).toEqual(['#8c1329']);
  expect(recent.list()[0]).toBe('#8c1329');
});

// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { PeekContext, usePeek } from './peek';

const log: string[] = [];
const peek = {
  show: (action: () => void) => {
    log.push('shown');
    action();
  },
  stop: () => void log.push('stopped'),
};

function Card() {
  const pick = () => log.push('picked');
  const { skipClick, ...rest } = usePeek(pick);
  return <button {...rest} onClick={() => !skipClick?.() && pick()} />;
}

let root: Root;
let card: HTMLButtonElement;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  log.length = 0;
  root = createRoot(document.body.appendChild(document.createElement('div')));
  act(() =>
    root.render(
      <PeekContext value={peek}>
        <Card />
      </PeekContext>,
    ),
  );
  card = document.querySelector('button')!;
});
afterEach(() => {
  act(() => root.unmount());
  document.body.replaceChildren();
  vi.useRealTimers();
});

const send = (type: string, pointerType: string) => {
  const e = new MouseEvent(type, { bubbles: true });
  Object.assign(e, { pointerType });
  act(() => void card.dispatchEvent(e));
};
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const press = (ms: number, pointerType = 'touch') => {
  send('pointerdown', pointerType);
  wait(ms);
  send('pointerup', pointerType);
  send('click', pointerType);
};

it('shows what a choice would do while a finger rests, and does not make it', () => {
  press(700);
  expect(log).toEqual(['shown', 'picked', 'stopped']);
});

it('makes the choice on the very next tap, however soon it comes', () => {
  press(700);
  log.length = 0;
  wait(80);
  press(60);
  expect(log).toEqual(['picked']);
});

it('stops when the choice disappears while it is being tried', () => {
  send('pointerover', 'mouse');
  wait(400);
  expect(log).toContain('shown');
  act(() => root.render(<PeekContext value={peek} />));
  expect(log.at(-1)).toBe('stopped');
});

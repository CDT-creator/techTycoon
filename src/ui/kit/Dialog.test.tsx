// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useBackButton } from '../../app/back';
import { Dialog } from './Dialog';

const onClose = vi.fn();
const behind = vi.fn();
const leave = vi.fn();
const Screen = () => {
  useBackButton(leave);
  return <button onClick={behind}>A bench behind</button>;
};
let root: Root;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  onClose.mockClear();
  behind.mockClear();
  root = createRoot(document.body.appendChild(document.createElement('div')));
  act(() =>
    root.render(
      <>
        <Screen />
        <Dialog open title="More" onClose={onClose}>
          <input />
        </Dialog>
      </>,
    ),
  );
});
afterEach(() => {
  act(() => root.unmount());
  document.body.replaceChildren();
});

const send = (el: Element, ...types: string[]) =>
  types.forEach((type) =>
    act(() => void el.dispatchEvent(new MouseEvent(type, { bubbles: true }))),
  );
const around = () => document.querySelector('.k-dialog-back')!;

it('waits for the end of a tap beside it, so nothing behind is pressed', () => {
  send(around(), 'pointerdown', 'pointerup');
  expect(onClose).not.toHaveBeenCalled();
  expect(document.querySelector('button')!.closest('[inert]')).not.toBeNull();
  send(around(), 'click');
  expect(onClose).toHaveBeenCalledOnce();
  expect(behind).not.toHaveBeenCalled();
});

it('stays when a finger only slides off something inside', () => {
  send(document.querySelector('input')!, 'pointerdown');
  send(around(), 'pointerup', 'click');
  expect(onClose).not.toHaveBeenCalled();
});

it('closes on the Back button of a phone, and leaves the screen under it alone', async () => {
  // The step for Back is added once everything has settled.
  await act(async () => new Promise((done) => setTimeout(done, 5)));
  act(() => void dispatchEvent(new PopStateEvent('popstate')));
  expect(onClose).toHaveBeenCalledOnce();
  expect(leave).not.toHaveBeenCalled();
});

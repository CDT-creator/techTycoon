// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it } from 'vitest';
import type { Company } from '../../design/types';
import { useGame } from '../../state/store';
import { SaveNotices, SavesDialog } from '.';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// jsdom has no layout, so it leaves this out.
Element.prototype.scrollTo = () => {};
Element.prototype.scrollIntoView = () => {};

const moth: Company = { founder: 'Zoë', name: 'Moth & Lamp', logo: 'orbit', colour: '#f2663c' };
const kite: Company = { founder: 'Ada', name: 'Kite Works', logo: 'orbit', colour: '#2244aa' };
const get = () => useGame.getState();

let root: Root;
let closed = 0;
beforeEach(() => {
  for (const { slot } of get().slots) get().removeSlot(slot);
  get().found(kite);
  get().newSlot();
  get().found(moth);
  get().start({ name: 'Nightjar' });
  closed = 0;
  root = createRoot(document.body.appendChild(document.createElement('div')));
  act(() =>
    root.render(
      <>
        <SavesDialog open onClose={() => closed++} />
        <SaveNotices />
      </>,
    ),
  );
});
afterEach(() => act(() => root.unmount()));

const words = () => document.body.textContent ?? '';
const buttons = () => [...document.querySelectorAll('button')];
/** Presses the last button with this name, which is the one in front. */
function press(name: string | RegExp) {
  const found = buttons().filter((b) => {
    const text = b.getAttribute('aria-label') ?? b.textContent ?? '';
    return typeof name === 'string' ? text === name : name.test(text);
  });
  expect(found.length, `a button called ${name}`).toBeGreaterThan(0);
  act(() => found.at(-1)!.click());
}
const cards = () =>
  [...document.querySelectorAll('.saves-list li')].map((li) => li.textContent ?? '');

it('shows five slots and what is in them', () => {
  expect(cards()).toHaveLength(5);
  expect(cards()[0]).toMatch(/^Kite Worksno phones/);
  expect(cards()[1]).toBe('Moth & Lamp1 phone, playing now');
  expect(cards()[2]).toBe('EmptySlot 3');
});

it('keeps a named copy, and goes back to it only after a question', () => {
  press('Keep a copy');
  press('Keep this copy');
  expect(words()).toContain('Copies you named, 1 of 3');
  act(() => void get().start({ name: 'Second' }));
  press(/^Go back to/);
  press('Stay here');
  expect(get().designs).toHaveLength(2);
  press(/^Go back to/);
  press('Go back to it');
  expect(get().designs.map((d) => d.name)).toEqual(['Nightjar']);
  expect(closed).toBe(1);
});

it('asks which copy has to go when there are three', () => {
  for (const name of ['A', 'B', 'C']) act(() => void get().keepCopy(name));
  press('Keep a copy');
  const replace = buttons().find((b) => b.textContent === 'Replace it with this copy')!;
  expect(replace.disabled).toBe(true);
  act(() => document.querySelectorAll<HTMLInputElement>('input[type=radio]')[2]!.click());
  act(() => replace.click());
  const named = get().slots[1]!.copies.filter((c) => c.kind === 'named');
  expect(named.map((c) => c.name).slice(1)).toEqual(['C', 'B']);
});

it('removes nothing until the player is sure', () => {
  press(/^Kite Works/);
  press('Remove');
  expect(words()).toContain('Remove Kite Works?');
  press('Keep it');
  expect(get().slots[0]!.company).toEqual(kite);
  press('Remove');
  press('Remove it for good');
  expect(get().slots[0]!.company).toBeNull();
  expect(get().company).toEqual(moth);
});

it('plays another company, and starts a new one', () => {
  press(/^Kite Works/);
  press('Play this one');
  expect(get().company).toEqual(kite);
  expect(closed).toBe(1);
  press(/^EmptySlot 3/);
  press('New company');
  expect(get().stack).toEqual([{ name: 'welcome' }]);
});

it('says so when all five slots are taken', () => {
  for (let i = 0; i < 3; i++) act(() => void get().copySlot(2));
  const full = buttons().find((b) => b.textContent === 'No free slot')!;
  expect(full.disabled).toBe(true);
});

it('puts questions and warnings in front of any screen', () => {
  act(() =>
    useGame.setState({ saveNews: { tone: 'warning', text: 'The last save was damaged.' } }),
  );
  expect(words()).toContain('The last save was damaged.');
  press('Carry on');
  expect(get().saveNews).toBeNull();
  const side = { company: 'Moth & Lamp', phones: 2, at: 0 };
  const clash = { slot: 2, where: 'tab' as const, mine: side, theirs: side, roomForBoth: true };
  act(() => useGame.setState({ clash }));
  expect(words()).toContain('Two versions of Moth & Lamp');
  for (const name of ['Take the other', 'Keep both', 'Keep this one'])
    expect(buttons().some((b) => b.textContent === name)).toBe(true);
  press('Close');
  expect(get().clash).toBeNull();
});

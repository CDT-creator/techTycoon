// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { template } from '../../../design/templates';
import { useGame } from '../../../state/store';
import { PeekContext } from '../../kit';
import { Readouts } from '../Readouts';
import type { StationPage } from '../station';
import { useLab } from '../useLab';
import { stationViews } from '.';

/** A page of a bench with the figures beside it, as in the lab but without the stage. */
function Bench({ id, Page }: { id: string; Page: StationPage['Page'] }) {
  const design = useGame((s) => s.designs.find((d) => d.id === id))!;
  const { edit, peek, peeked } = useLab(design);
  return (
    <PeekContext value={peek}>
      <Readouts design={design} peeked={peeked} onOpen={() => {}} />
      <div className="lab-side-body">
        <Page design={design} edit={edit} look={() => {}} expert={false} />
      </div>
    </PeekContext>
  );
}

/** Takes every call and every setting, and is 1 as a number. The pictures do not matter here. */
const brush: object = new Proxy(() => brush, {
  get: (_, key) => (key === Symbol.toPrimitive ? () => 1 : brush),
  set: () => true,
});
/** Stands in for what this page without a screen has not got. */
class Nothing {
  observe() {}
  disconnect() {}
}

let root: Root;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  for (const name of ['ResizeObserver', 'IntersectionObserver', 'Path2D'])
    vi.stubGlobal(name, Nothing);
  Element.prototype.scrollTo = () => {};
  vi.useFakeTimers();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(brush as never);
  root = createRoot(document.body.appendChild(document.createElement('div')));
});
afterEach(() => {
  act(() => root.unmount());
  document.body.replaceChildren();
  vi.useRealTimers();
  vi.restoreAllMocks();
});
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const send = (card: Element, type: string) =>
  act(() => {
    card.dispatchEvent(
      Object.assign(new MouseEvent(type, { bubbles: true }), { pointerType: 'touch' }),
    );
  });

const textOf = (el: Element | null) => el?.textContent ?? '';

const all = (what: string) => [...document.querySelectorAll(what)];

/** Rests a finger on every card there is, and holds its price up against the cost beside the phone. */
function comparePrices() {
  wait(1500);
  for (const card of all('.k-card[aria-checked=false]:not([aria-disabled])')) {
    send(card, 'pointerdown');
    wait(400);
    const change = textOf(document.querySelector('[data-figure=cost] em'));
    send(card, 'pointerup');
    const price = card.querySelector('.k-card-cost');
    // A card without a price says that nothing changes.
    expect(price ? textOf(price) : '', textOf(card)).toBe(change || (price ? 'Same cost' : ''));
  }
}

const pages = Object.values(stationViews).flatMap(({ id, pages: views }) =>
  views.map((page) => ({ ...page, name: `${id}, ${page.label}` })),
);

describe.each([2007, 2016, 2024])('the prices on the cards of %i', (year) => {
  it.each(pages)('are what a tap does to the cost of the phone: $name', ({ Page }) => {
    const { id: _, createdAt: _c, updatedAt: _u, ...phone } = template(year, 'top');
    const id = useGame.getState().start(phone);
    act(() => root.render(<Bench id={id} Page={Page} />));
    comparePrices();
    // The materials lie in drawers.
    for (const drawer of all('[role=tab][aria-selected=false]')) {
      act(() => (drawer as HTMLElement).click());
      comparePrices();
    }
  });
});

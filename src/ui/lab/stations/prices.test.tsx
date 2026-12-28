// @vitest-environment jsdom
import { act } from 'react';
import { describe, expect, it } from 'vitest';
import { stations } from '../../../design/stations';
import { template } from '../../../design/templates';
import { useGame } from '../../../state/store';
import { PeekContext } from '../../kit';
import { onAPage, show, wait } from '../fakes';
import { Readouts } from '../Readouts';
import type { StationPage } from '../station';
import { useLab } from '../useLab';
import { pagesOf } from '.';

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

onAPage();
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

const pagesIn = (year: number) =>
  stations.flatMap(({ id }) =>
    pagesOf(id, template(year, 'top')).map((page) => ({ ...page, name: `${id}, ${page.label}` })),
  );

describe.each([2007, 2016, 2024])('the prices on the cards of %i', (year) => {
  it.each(pagesIn(year))('are what a tap does to the cost of the phone: $name', ({ Page }) => {
    const { id: _, createdAt: _c, updatedAt: _u, ...phone } = template(year, 'top');
    const id = useGame.getState().start(phone);
    show(<Bench id={id} Page={Page} />);
    comparePrices();
    // The materials lie in drawers.
    for (const drawer of all('[role=tab][aria-selected=false]')) {
      act(() => (drawer as HTMLElement).click());
      comparePrices();
    }
  });
});

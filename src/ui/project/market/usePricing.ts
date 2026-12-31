import { useEffect, useMemo, useState } from 'react';
import { groupCards, type Job } from '../../../business';
import type { BuyerId } from '../../../design/types';
import { useGame } from '../../../state/store';
import { snapTo } from '../../kit/format';
import type { Choice } from '../useChoice';
import { hillOf } from './hill';
import { scaleOf } from './scale';
import { offerFor } from './sums';
import { whyPrice } from './why';

/**
 * Everything the price screen shows, for the group that is shown and the price that is tried. `pricing` is
 * false while the buyers are still being chosen: then every group stands at its fair price.
 */
export function usePricing(job: Job, choice: Choice<BuyerId>, pricing: boolean) {
  const { design } = job;
  const group = pricing ? design.aim : choice.shown!;
  const cards = useMemo(() => groupCards(job), [job]);
  const card = cards.find((c) => c.id === group)!;
  const offer = useMemo(() => offerFor(job, group), [job, group]);

  // While the dial is held the price is only tried. It is written down once the finger lifts, and forgotten here:
  // from then on the job says what the price is, also when another tab changes it.
  const [tried, setTried] = useState<{ group: BuyerId; dollars: number } | null>(null);
  const [held, setHeld] = useState(false);
  const price = !pricing ? offer.fair : tried?.group === group ? tried.dollars : offer.price;
  useEffect(() => {
    if (!tried || held) return;
    if (pricing && price !== offer.price) useGame.getState().setPrice(price);
    setTried(null);
  }, [pricing, tried, held, price, offer.price]);

  const now = useMemo(() => offer.answer(price), [offer, price]);
  const fair = useMemo(() => offer.answer(offer.fair), [offer]);
  const cheapest = useMemo(() => offer.answer(offer.dial.min), [offer]);
  const hill = useMemo(() => (pricing ? hillOf(offer.answer, offer.dial) : null), [pricing, offer]);

  // The five groups share one scale, and so do all prices for one of them.
  const groups = useMemo(
    () => cards.map(({ id }) => offerFor(job, id)).map((o) => o.answer(o.fair)),
    [cards, job],
  );
  const scale = useMemo(
    () => scaleOf(hill ? hill.spots.map((s) => offer.answer(s.price)) : groups),
    [hill, offer, groups],
  );
  const chosen = groups[cards.findIndex((c) => c.id === choice.picked)]!;
  const trying = pricing ? held : choice.shown !== choice.picked;
  return {
    cards,
    card,
    offer,
    price,
    now,
    hill,
    scale,
    held,
    setHeld,
    /** What the figures are held against while something is tried. */
    was: trying ? (pricing ? fair : chosen) : null,
    why: whyPrice(now, fair, cheapest, offer.outlook, job),
    set: (dollars: number) =>
      setTried({ group, dollars: snapTo(dollars, offer.dial.min, offer.dial.max, 1) }),
  };
}

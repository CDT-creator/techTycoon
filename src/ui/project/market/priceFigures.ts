import type { GroupCard, PriceAnswer } from '../../../business';
import { measure } from '../../kit';
import type { Figure } from '../figures';
import { backStory, fairStory, scoreStory, splitStory, wantedStory } from './priceStories';
import { changed, crowd, each, marks } from './say';
import type { Offer } from './sums';

/** What a price comes to, beside the phone. `was` is what it is held against while something is being tried. */
export function priceFigures(
  offer: Offer,
  group: GroupCard,
  now: PriceAnswer,
  was: PriceAnswer | null,
): Figure[] {
  const { score, phones, shops, received, margin, breakEven } = now;
  return [
    {
      id: 'fair',
      picture: 'rival',
      text: `$${measure(offer.fair)}`,
      label: 'is a fair price',
      story: () => fairStory(offer, group),
    },
    {
      id: 'score',
      picture: 'review',
      text: marks(score.middle),
      label: `score, ${marks(score.low)} to ${marks(score.high)}`,
      ...changed(score.middle, was?.score.middle, marks, 0.05),
      story: () => scoreStory(offer, now),
    },
    {
      id: 'wanted',
      picture: 'fans',
      text: crowd(phones.middle),
      label: 'would buy one',
      ...changed(phones.middle, was?.phones.middle, crowd, 50),
      story: () => wantedStory(offer, group, now),
    },
    {
      id: 'shops',
      picture: 'shop',
      text: each(shops),
      label: 'the shops keep',
      story: () => splitStory(offer, now, each(shops), 'for the shops'),
    },
    {
      id: 'received',
      picture: 'money',
      text: each(received),
      label: 'comes in',
      story: () => splitStory(offer, now, each(received), 'comes in'),
    },
    {
      id: 'margin',
      picture: 'cost',
      text: each(margin),
      label: 'left on each',
      over: margin <= 0,
      ...changed(margin, was?.margin, each, 100),
      story: () => splitStory(offer, now, each(margin), 'left on each phone'),
    },
    {
      id: 'back',
      picture: 'tick',
      text: breakEven === null ? 'Never' : measure(breakEven),
      label: 'to break even',
      over: breakEven === null || breakEven > phones.middle,
      story: () => backStory(offer, now),
    },
  ];
}

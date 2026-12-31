import type { GroupCard, PriceAnswer, Range } from '../../../business';
import { measure } from '../../kit';
import type { Figure } from '../figures';
import {
  backStory,
  fairStory,
  fansStory,
  scoreStory,
  splitStory,
  wantedStory,
  worthStory,
} from './priceStories';
import { changed, crowd, each, marks } from './say';
import type { Offer } from './sums';

const dollars = (n: number) => `$${measure(n)}`;
const spanOf = ({ low, high }: Range) => `${dollars(low)}\u2013${measure(high)}`;

/** What a price comes to, beside the phone. `was` is what it is held against while something is being tried. */
export function priceFigures(
  offer: Offer,
  group: GroupCard,
  now: PriceAnswer,
  was: PriceAnswer | null,
): Figure[] {
  const { score, phones, margin, breakEven, fans } = now;
  const { willPay } = offer.outlook;
  return [
    {
      id: 'fair',
      picture: 'rival',
      text: `$${measure(offer.fair)}`,
      label: 'is a fair price',
      story: () => fairStory(offer, group),
    },
    {
      id: 'worth',
      picture: 'money',
      text: willPay.low === willPay.high ? dollars(willPay.low) : spanOf(willPay),
      label: 'they may pay',
      story: () => worthStory(offer),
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
      picture: 'forecast',
      text: crowd(phones.middle),
      label: 'would buy one',
      ...changed(phones.middle, was?.phones.middle, crowd, 50),
      story: () => wantedStory(offer, group, now),
    },
    {
      id: 'fans',
      picture: 'fans',
      text: `${fans < 0 ? '\u2212' : '+'}${crowd(Math.abs(fans))}`,
      label: fans < 0 ? 'fans lost' : 'fans won',
      over: fans < 0,
      ...changed(fans, was?.fans, crowd, 10),
      story: () => fansStory(offer, now),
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

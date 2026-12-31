import { type GroupCard, MOST_POINTS, type PriceAnswer } from '../../../business';
import { measure } from '../../kit';
import { called, capital } from '../../lab/sheet/people';
import type { Story } from '../Story';
import { crowd, crowds, each, marks } from './say';
import type { Offer } from './sums';

const dollars = (n: number) => `$${measure(n)}`;

/** Where the fair price comes from: the phones it stands beside, seen with the eyes of these people. */
export function fairStory({ fair, job }: Offer, group: GroupCard): Story {
  const { fair: worth, below, above } = group;
  const who = called(group.id);
  const fit = `a Fit of ${marks(worth.fit)}`;
  return {
    picture: 'rival',
    figure: dollars(fair),
    about: `is fair to ${who}`,
    says:
      worth.by === 'aisle'
        ? `${capital(who)} would give ${dollars(worth.worth)} for ${fit}. But the next aisle sells phones as good as this for ${dollars(worth.aisle)}, and they know the way.`
        : `It is what ${who} give for ${fit} in ${job.project.year}, whoever makes it. What it costs you does not come into it.`,
    heading: 'Worth to them',
    lines: [
      { label: `${job.design.name}, Fit ${marks(worth.fit)}`, amount: fair, text: dollars(fair) },
      ...[below, above]
        .filter((rival) => rival !== undefined)
        .map(({ design, fit: suits, price, fair: worthTo }) => ({
          label: `${design.name}, Fit ${marks(suits)}. Costs ${dollars(price)}`,
          amount: worthTo,
          text: dollars(worthTo),
          kind: 'rest' as const,
        })),
    ],
  };
}

const PARTS = [
  ['fit', 'Fit: what it does for them'],
  ['value', 'Value: what it asks for that'],
  ['reliability', 'Reliability: bugs and heat'],
  ['design', 'Design: looks and box'],
] as const;

export function scoreStory({ outlook }: Offer, { price, score }: PriceAnswer): Story {
  const parts = outlook.parts(price);
  return {
    picture: 'review',
    figure: `${marks(score.low)} to ${marks(score.high)}`,
    about: 'from the reviewers',
    says: 'Two things nobody knows yet: the bugs that still hide in it, and how its buyers will talk. Testing narrows the first, asking buyers the second.',
    heading: `What makes ${marks(score.middle)}`,
    lines: PARTS.map(([id, label]) => ({
      label,
      amount: parts[id],
      text: `${marks(parts[id])} of ${MOST_POINTS[id]}`,
    })),
  };
}

export function wantedStory(offer: Offer, group: GroupCard, { phones }: PriceAnswer): Story {
  const { id, people, open } = group;
  return {
    picture: 'fans',
    figure: crowds(phones),
    about: 'would buy one',
    says: `Without any advertising, which comes with the launch plan. ${open}`.trim(),
    heading: 'From everybody to the till',
    lines: [
      {
        label: `${capital(called(id))} who buy a phone in 16 weeks`,
        amount: people,
        text: crowd(people),
        kind: 'limit',
      },
      { label: 'See this one', amount: offer.seen, text: crowd(offer.seen) },
      { label: 'Take it home', amount: phones.middle, text: crowd(phones.middle) },
    ],
  };
}

export function splitStory(
  { unitCost }: Offer,
  { price, shops, margin }: PriceAnswer,
  figure: string,
  about: string,
): Story {
  return {
    picture: 'money',
    figure,
    about,
    says: 'Shops keep a fifth of every price. The rest has to make the phone first. What is left then pays for tools, tests and the evenings.',
    heading: `Where ${dollars(price)} goes`,
    lines: [
      { label: 'The shops', amount: shops, text: each(shops) },
      { label: 'Making it', amount: unitCost, text: each(unitCost) },
      { label: 'Left for you', amount: Math.max(0, margin), text: each(margin) },
    ],
  };
}

export function backStory({ spent }: Offer, answer: PriceAnswer): Story {
  const { margin, breakEven, evenAt, phones } = answer;
  const wanted = { label: 'Would buy one', amount: phones.middle, text: crowd(phones.middle) };
  if (breakEven === null)
    return {
      picture: 'tick',
      figure: 'Never',
      about: 'at this price',
      says: 'Every phone that is sold makes it worse, so no number of them brings the money back.',
    };
  return {
    picture: 'tick',
    figure: measure(breakEven),
    about: 'phones to break even',
    says: `Tools, tests and papers have cost ${each(spent)} so far, and each phone pays ${each(margin)} of it back. With storage and repairs it takes ${evenAt === null ? 'more than anybody can sell' : measure(evenAt)}. The campaign comes on top.`,
    heading: 'Phones',
    lines: [
      { label: 'To break even', amount: breakEven, text: measure(breakEven), kind: 'limit' },
      wanted,
    ],
  };
}

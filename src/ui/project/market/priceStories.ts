import { type GroupCard, MOST_POINTS, type PriceAnswer, temperOf } from '../../../business';
import { measure } from '../../kit';
import { called, capital } from '../../lab/sheet/people';
import type { Story } from '../Story';
import { crowd, crowds, each, marks } from './say';
import type { Offer } from './sums';
import { whyThey } from './why';
import { rivalLine, seenLine } from './worldWords';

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

/** What these buyers would really pay, as far as anybody knows, and what a price does to them. */
export function worthStory({ fair, group, outlook, job }: Offer): Story {
  const { low, middle, high } = outlook.willPay;
  const [least, most] = [dollars(low), dollars(high)];
  return {
    picture: 'fans',
    figure: low === high ? least : `${least} to ${most}`,
    about: `is where ${called(group)} may stop`,
    says: `${whyThey(outlook, job)} Up to that price nobody is lost. Beyond it they walk. ${temperOf(group).says} The reviewers go by the fair price, whatever buyers do.`,
    heading: 'What they may pay',
    lines: [
      { label: 'If they like it less', amount: low, text: least },
      { label: 'As far as anybody knows', amount: middle, text: dollars(middle) },
      { label: 'If they like it more', amount: high, text: most },
      { label: 'The fair price', amount: fair, text: dollars(fair), kind: 'limit' },
    ],
  };
}

/** What a price does to the next phone: fans, and the room in the shops that follows the score. */
export function fansStory({ outlook }: Offer, now: PriceAnswer): Story {
  const { score, fans } = now;
  const best = outlook.score(outlook.fair.price).middle;
  return {
    picture: 'fans',
    figure: `${fans < 0 ? '\u2212' : '+'}${crowd(Math.abs(fans))}`,
    about: fans < 0 ? 'fans lost' : 'fans won',
    says: 'Fans look for a new phone about every nine months, and bring somebody along. The shops give your next phone room by the score of this one. A dear price costs both, and a low one buys fans.',
    heading: 'For the next phone',
    lines: [
      {
        label: 'Room in the shops, of what a 7 gets',
        amount: score.middle,
        text: `${Math.round((score.middle / 7) * 100)}%`,
      },
      {
        label: 'The same at the fair price',
        amount: best,
        text: `${Math.round((best / 7) * 100)}%`,
        kind: 'rest',
      },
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
    says: [
      'Without any advertising, which comes with the launch plan.',
      open,
      seenLine(offer.outlook, offer.job),
      rivalLine(offer.outlook, offer.job),
    ]
      .filter(Boolean)
      .join(' '),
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

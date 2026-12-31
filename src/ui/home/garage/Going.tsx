import { memo, useMemo, useState } from 'react';
import { sound } from '../../../audio';
import { type Business, INTEREST, monthlyOf, monthName } from '../../../business';
import type { PhoneDesign } from '../../../design/types';
import { useGame } from '../../../state/store';
import { type ObjectId, objects } from '../../lab/objects';
import { dollars } from '../../project/costs';
import { DatePage } from '../office/DatePage';
import { MoneyPage } from '../office/MoneyPage';
import { Photo, standing } from '../Photo';
import { putOnBench } from '../starting';
import { STOPS } from './coming';
import { go, openPage } from './go';
import { type Going, goingOn } from './goingOn';
import { doubtText, HERE, inDays, newsText, outcomeText } from './words';

interface GoingProps {
  business: Business;
  designs: PhoneDesign[];
  onJob(): void;
}

/** What is going on: the phone in development, those in the shops, and what has just come in. */
export function GoingOn({ business, designs, onJob }: GoingProps) {
  const cards = useMemo(() => goingOn(business, designs), [business, designs]);
  const [month, setMonth] = useState<string | null>(null);
  const [rival, setRival] = useState(false);
  if (!cards.length) return null;
  const open = (card: Going) => {
    switch (card.kind) {
      case 'job':
        if (card.waits && business.project?.waits) return go({ name: business.project.waits });
        sound('open');
        return onJob();
      case 'sale':
      case 'doubt':
        return openPage(card.design);
      case 'ready':
        sound('pick');
        return putOnBench(card.design.id);
      case 'news':
        return go({ name: 'news', year: card.card.year });
      case 'rival':
        sound('open');
        return setRival(true);
      case 'bank':
        sound('open');
        return setMonth('');
      case 'month':
        sound('open');
        return setMonth(`${card.period.year}-${card.period.month}`);
    }
  };
  return (
    <>
      <ul className="garage-going" aria-label="What is going on">
        {cards.map((card) => (
          <li key={keyOf(card)}>
            <button
              type="button"
              data-kind={card.kind}
              data-waits={(card.kind === 'job' && card.waits) || undefined}
              onClick={() => open(card)}
            >
              <Card card={card} business={business} />
            </button>
          </li>
        ))}
      </ul>
      {rival && <DatePage onClose={() => setRival(false)} />}
      {month !== null && <MoneyPage month={month} onClose={() => setMonth(null)} />}
    </>
  );
}

const keyOf = (card: Going) =>
  'design' in card
    ? `${card.kind} ${card.design.id}`
    : card.kind === 'news'
      ? `news ${card.card.on}`
      : card.kind === 'month'
        ? `month ${card.period.month}`
        : card.kind;

const count = (n: number) => n.toLocaleString('en-GB');

function Card({ card, business }: { card: Going; business: Business }) {
  switch (card.kind) {
    case 'job': {
      const { next, days, share } = card.progress;
      const stop = STOPS[next];
      return (
        <>
          <Picture of={stop.picture} />
          <b dir="auto">{card.design.name}</b>
          <span className="figure">{card.waits ? HERE[next] : `${stop.name} ${inDays(days)}`}</span>
          <i className="garage-way" style={{ '--share': share } as React.CSSProperties} />
        </>
      );
    }
    case 'sale': {
      const { last, week, stock, soldOut } = card.pulse;
      return (
        <>
          <Portrait design={card.design} />
          <b dir="auto">{card.design.name}</b>
          <span className="figure">{week ? `${count(last)} a week` : 'First week'}</span>
          <span className="figure" data-tone={soldOut ? 'bad' : undefined}>
            {soldOut ? 'Sold out' : `${count(stock)} left`}
          </span>
          <Weeks sold={card.product.tally.weeks} />
        </>
      );
    }
    case 'ready':
      return (
        <>
          <Picture of="tick" />
          <b dir="auto">{card.design.name}</b>
          <span>can be built from today</span>
        </>
      );
    case 'doubt':
      return (
        <>
          <Picture of="review" />
          <b dir="auto">{card.design.name}</b>
          <span>{doubtText(card.reply, card.hurt)}</span>
          <span className="figure" data-tone={card.hurt.fans > 0 ? 'bad' : 'good'}>
            {outcomeText(card.hurt)}
          </span>
        </>
      );
    case 'bank':
      return (
        <>
          <Picture of="cash" />
          <b>The bank lends you</b>
          <span className="figure" data-tone="bad">
            {dollars(card.owed)}, at {INTEREST * 100}% a month
          </span>
        </>
      );
    case 'month': {
      const paid = card.period.sums.pay ?? 0;
      const { hired } = monthlyOf(business);
      return (
        <>
          <Picture of="calendar" />
          <b>{monthName(card.period.month!)} is paid for</b>
          <span className="figure">
            {card.change === paid
              ? `Pay and rent ${dollars(paid)}${hired ? `, with ${hired} hired` : ''}`
              : `${card.change > 0 ? '+' : ''}${dollars(card.change)} in all`}
          </span>
        </>
      );
    }
    case 'rival':
      return (
        <>
          <Picture of="rival" />
          <b>{card.maker}</b>
          <span>a new phone {inDays(card.day - business.day)}</span>
        </>
      );
    case 'news': {
      const [first, ...more] = card.card.arrivals;
      return (
        <>
          <Picture of="news" />
          <b>Just in the shops</b>
          <span>
            {newsText(first!)}
            {more.length > 0 && ` and ${more.length} more`}
          </span>
        </>
      );
    }
  }
}

const Picture = ({ of }: { of: ObjectId }) => <img src={objects[of]} alt="" />;
const Portrait = memo(function Portrait({ design }: { design: PhoneDesign }) {
  const company = useGame((s) => s.company);
  return <Photo design={design} company={company} {...standing(design)} />;
});

/** The phones sold in each week so far, as a row of small bars. */
function Weeks({ sold }: { sold: number[] }) {
  if (sold.length < 2) return null;
  const top = Math.max(...sold, 1);
  return (
    <svg className="garage-weeks" viewBox="0 0 48 20" preserveAspectRatio="none" aria-hidden>
      {sold.map((n, i) => (
        <rect
          key={i}
          x={i * 3}
          y={20 - Math.max(1, (n / top) * 20)}
          width="2"
          height={Math.max(1, (n / top) * 20)}
        />
      ))}
    </svg>
  );
}

import type { OrderAnswer, OrderEnd, Range } from '../../../business';
import { about, crowd } from './say';

const ENDS: { id: keyof Range; name: string }[] = [
  { id: 'low', name: 'If few want it' },
  { id: 'middle', name: 'As expected' },
  { id: 'high', name: 'If many want it' },
];

/** What happens to the stock at the end of the sale. */
function rest({ left, missed }: OrderEnd): string {
  if (left >= 10) return `${crowd(left)} left over`;
  if (missed >= 10) return `${crowd(missed)} go without`;
  return 'Not one too many';
}

/** The bet in three sums: what the order comes to, whichever way the launch goes. */
export function Outcomes({ order }: { order: OrderAnswer }) {
  return (
    <ul className="market-order-ends">
      {ENDS.map(({ id, name }) => {
        const end = order.ends[id];
        const won = end.profit >= 0;
        return (
          <li key={id} data-won={won}>
            <span>{name}</span>
            <b className="figure">
              {won ? '+' : ''}
              {about(end.profit)}
            </b>
            <small>{rest(end)}</small>
          </li>
        );
      })}
    </ul>
  );
}

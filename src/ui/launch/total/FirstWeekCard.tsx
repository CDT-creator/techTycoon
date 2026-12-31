import { useMemo } from 'react';
import { dateText, firstWeekOf, type Product, today } from '../../../business';
import { useGame } from '../../../state/store';
import { measure } from '../../kit';
import { objects } from '../../lab/objects';
import { crowd, crowds } from '../../project/market/say';
import { Span } from './Span';

/**
 * What the shops may sell within a week, by the forecast that the order was made on. How it really goes is counted
 * a week later: nothing that has not happened yet is told as if it had.
 */
export function FirstWeekCard({ product }: { product: Product }) {
  const { low, high } = useMemo(() => firstWeekOf(product).week.forecast, [product]);
  const opened = useGame((s) => s.business!.opened);
  const counted = today({ opened, day: product.launched + 7 });
  return (
    <div className="total-week" role="status">
      <h2 className="visually-hidden">The first week</h2>
      <ul>
        <li>
          <img src={objects.fans} alt="" />
          <span>
            <b className="figure">{crowds({ low, high })}</b>
            <small>may be sold in the first week</small>
          </span>
        </li>
        <li>
          <img src={objects.stock} alt="" />
          <span>
            <b className="figure">{measure(product.tally.stock)}</b>
            <small>are waiting for them</small>
          </span>
        </li>
      </ul>
      <Span
        from={0}
        to={high * 1.25}
        expected={{ low, middle: (low + high) / 2, high }}
        value={null}
        label="The forecast for this week"
        format={crowd}
      />
      <p>Nobody knows yet. On {dateText(counted)} the shops count what they have sold.</p>
    </div>
  );
}

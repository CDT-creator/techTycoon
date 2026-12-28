import { useMemo } from 'react';
import { eachOf, firstWeekOf, type Product, stockLine } from '../../../business';
import { money, signed } from '../../kit';
import { objects } from '../../lab/objects';
import { Span } from './Span';

const count = (n: number) => Math.round(n).toLocaleString('en-GB');

/** What the shops will have sold within a week, beside the forecast that the order was made on. */
export function FirstWeekCard({ product }: { product: Product }) {
  const first = useMemo(() => firstWeekOf(product), [product]);
  const { week, fans } = first;
  const { low, high } = week.forecast;
  return (
    <div className="total-week" role="status">
      <h2 className="visually-hidden">The first week</h2>
      <ul>
        <li>
          <img src={objects.shop} alt="" />
          <span>
            <b className="figure">{count(week.sold)}</b>
            <small>sold in a week</small>
          </span>
        </li>
        <li>
          <img src={objects.cash} alt="" />
          <span>
            <b className="figure">{money((week.sold * eachOf(product).received) / 100)}</b>
            <small>from the shops</small>
          </span>
        </li>
        <li>
          <img src={objects.fans} alt="" />
          <span>
            <b className="figure">{signed(fans, count)}</b>
            <small>{fans < 0 ? 'fans lost' : 'fans won'}</small>
          </span>
        </li>
      </ul>
      <Span
        from={0}
        to={Math.max(high * 1.25, week.wanted * 1.1)}
        expected={week.forecast}
        value={week.wanted}
        label={`The forecast for this week: ${count(low)} to ${count(high)}`}
        format={count}
      />
      <p>{stockLine(first, product)}</p>
    </div>
  );
}

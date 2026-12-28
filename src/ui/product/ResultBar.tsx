import type { CSSProperties } from 'react';
import { type Product, soldBy } from '../../business';
import { count } from './figures';

/**
 * A whole sale in one picture: phones sold and phones left over, up to all that were made, over what the
 * forecast had said. Buyers who found an empty shelf stand beyond the end of the bar.
 */
export function ResultBar({ product }: { product: Product }) {
  const { tally, made, cleared, order } = product;
  const { low, middle, high } = order.phones;
  const sold = soldBy(tally);
  const wanted = sold + tally.missed;
  const end = Math.max(high, made, wanted) * 1.02;
  const at = (n: number) => `${(100 * n) / end}%`;
  const style = {
    '--sold': at(sold),
    '--made': at(made),
    '--wanted': at(wanted),
    '--low': at(low),
    '--middle': at(middle),
    '--high': at(high),
  } as CSSProperties;
  const key = [
    { of: 'sold', name: 'sold', value: count(sold) },
    cleared > 0 && { of: 'left', name: 'left over', value: count(cleared) },
    tally.missed > 0 && { of: 'missed', name: 'found none', value: count(tally.missed) },
    { of: 'forecast', name: 'forecast', value: `${count(low)} to ${count(high)}` },
  ].filter((k) => k !== false);
  return (
    <figure className="result" style={style}>
      <div className="result-bar" aria-hidden>
        <i className="result-forecast" />
        <i className="result-middle" />
        <i className="result-made" />
        <i className="result-sold" />
        {tally.missed > 0 && <i className="result-missed" />}
      </div>
      <figcaption>
        {key.map((k) => (
          <span key={k.of} data-of={k.of}>
            <b className="figure">{k.value}</b> {k.name}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}

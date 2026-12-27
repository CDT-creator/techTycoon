import { buyers, marketOf } from '../../../design/buyers';
import type { BuyerId } from '../../../design/types';
import { groupKeys } from '../../kit/shared';
import { Face } from '../../lab/sheet/Face';

interface AimsProps {
  value: BuyerId;
  year: number;
  onPick(id: BuyerId): void;
}

/** The five groups of buyers in five lines: who they are, what they want and what they pay. */
export function Aims({ value, year, onPick }: AimsProps) {
  return (
    <div
      className="start-aims"
      role="radiogroup"
      aria-label="Who it is for"
      onKeyDown={(e) => groupKeys(e)}
    >
      {buyers.map(({ id, name, wish }) => {
        const { share, price } = marketOf(id, year);
        const on = id === value;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            data-item
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            onClick={() => onPick(id)}
          >
            <Face id={id} round />
            <b>{name}</b>
            <span>
              {Math.round(share * 100)}%<i> of buyers</i>
            </span>
            <span className="figure">
              ${price[0].toLocaleString('en-GB')} to ${price[1].toLocaleString('en-GB')}
            </span>
            <span>{wish}</span>
          </button>
        );
      })}
    </div>
  );
}

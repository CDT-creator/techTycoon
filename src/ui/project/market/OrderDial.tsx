import { type CSSProperties, useEffect, useRef } from 'react';
import { sound } from '../../../audio';
import type { OrderAnswer, Range } from '../../../business';
import { measure } from '../../kit';
import { useSlide } from '../../kit/useSlide';
import type { Axis } from './axis';
import type { Bill } from './bill';
import { MoneyPicture } from './MoneyPicture';
import './order.css';
import { about } from './say';

interface OrderDialProps {
  axis: Axis;
  bill: Bill;
  phones: Range;
  /** The order as it is, and the most there is money for. */
  order: OrderAnswer;
  step: number;
  least: number;
  largest: number;
  onSlide(units: number): void;
}

/** Share of the picture that the words at the turning point need before the line of the order. */
const ROOM = 0.12;

/**
 * The order on a ruler of phones. The picture of money out against phones sold stands on the same ruler, so
 * the three numbers of the bet lie in one line: where the money is back, what people may want, and the order.
 */
export function OrderDial(p: OrderDialProps) {
  const { axis, bill, phones, order, step, least, largest, onSlide } = p;
  const { back } = bill;
  const track = useRef<HTMLDivElement>(null);
  const { held, area, onKeyDown } = useSlide({
    track,
    value: order.units,
    min: 0,
    max: axis.most,
    step,
    set: (units) => onSlide(Math.max(least, Math.min(units, largest))),
  });
  useThuds(order.units, held);
  const share = (n: number) => Math.min(1, n / axis.most);
  const numbers = Array.from(
    { length: Math.floor(axis.most / axis.every) },
    (_, i) => i * axis.every,
  );
  const style = { '--at': share(order.units), '--reach': share(largest) } as CSSProperties;
  return (
    <div className="market-order-dial" data-held={held || undefined} style={style} {...area}>
      <div className="market-order-wall">
        <MoneyPicture
          bill={bill}
          phones={phones}
          most={axis.most}
          top={axis.top}
          words={{
            paid: (
              <>
                paid <b className="figure">{about(bill.paid)}</b>
              </>
            ),
            earned: 'comes in',
            ...(back !== null && share(order.units) - share(back) > ROOM && { back: 'money back' }),
            hill: 'may be wanted',
          }}
          label={`An order of ${measure(order.units)}. ${
            back === null
              ? 'It never pays for itself'
              : `The money is back after ${measure(back)} phones`
          }, and between ${measure(phones.low)} and ${measure(phones.high)} may be wanted.`}
        />
      </div>
      <i className="market-order-line" />
      <div ref={track} className="market-order-edge">
        {numbers.map((n) => (
          <span key={n} className="figure" style={{ left: `${share(n) * 100}%` }}>
            {measure(n)}
          </span>
        ))}
        <i className="market-order-stop" />
      </div>
      <div
        className="market-order-thumb"
        role="slider"
        tabIndex={0}
        aria-label="Phones to order"
        aria-valuemin={least}
        aria-valuemax={Math.min(axis.most, largest)}
        aria-valuenow={order.units}
        aria-valuetext={`${measure(order.units)} phones`}
        onKeyDown={onKeyDown}
      />
    </div>
  );
}

/** A quiet knock for every thousand phones that the dial passes, as the cartons come down. */
function useThuds(units: number, held: boolean) {
  const thousands = Math.floor(units / 1000);
  const last = useRef(thousands);
  useEffect(() => {
    if (last.current !== thousands && held) sound('tick');
    last.current = thousands;
  }, [thousands, held]);
}

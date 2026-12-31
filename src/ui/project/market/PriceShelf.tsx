import { type CSSProperties, useEffect, useRef } from 'react';
import type { Neighbour } from '../../../business';
import { sound } from '../../../audio';
import type { Company } from '../../../design/types';
import { ScalePhoto } from '../../device/Photo';
import '../../device/device.css';
import { measure } from '../../kit';
import { useSlide } from '../../kit/useSlide';
import { type Hill, spread } from './hill';
import { RulerNumber } from './RulerNumber';
import { numbersIn } from './axis';
import './order.css';
import './shelf.css';
import type { Offer } from './sums';
import { Wall } from './Wall';

interface PriceShelfProps {
  offer: Offer;
  company: Company | null;
  hill: Hill;
  price: number;
  onSlide(price: number): void;
  onHeld(held: boolean): void;
  /** The phones it is held against, cheaper and dearer. A tap on one compares it. */
  rivals: readonly Neighbour[];
  onRival(rival: Neighbour): void;
}

/** Share of the shelf that a ticket needs. */
const TICKET = 0.13;
/** Pixels from top to bottom of a photograph. The phone fills a little more than half of it. */
const PIXELS = 420;

/**
 * The price dial is a shelf in a shop. The rivals of the day stand on it at their prices, with a ticket on
 * the edge as in any shop, and this phone slides along between them. On the wall behind lies what every
 * price would bring.
 */
export function PriceShelf(p: PriceShelfProps) {
  const { offer, company, hill, price, rivals, onHeld } = p;
  const { min, max } = hill;
  const { design } = offer.job;
  const track = useRef<HTMLDivElement>(null);
  const { held, area, onKeyDown } = useSlide({
    track,
    value: price,
    min,
    max,
    step: 1,
    standard: offer.fair,
    set: p.onSlide,
  });
  useEffect(() => onHeld(held), [held, onHeld]);
  const { willPay } = offer.outlook;
  useClicks(price, held, [offer.fair, willPay.low, willPay.high, ...rivals.map((r) => r.price)]);

  // What costs more than the dial goes to waits at its end, with an arrow.
  const share = (dollars: number) =>
    Math.min(1, Math.max(0, (dollars - min) / Math.max(1, max - min)));
  const places = spread(
    rivals.map((r) => share(r.price)),
    TICKET,
  );
  // The word would only show in halves behind the thumb.
  const near = Math.abs(share(price) - share(offer.fair)) < 0.07;
  const tallest = Math.max(design.body.height, ...rivals.map((r) => r.design.body.height));
  const style = {
    '--tallest': tallest,
    '--at': share(price),
    '--fair': share(offer.fair),
    '--worthless': share(offer.fair * 1.5),
  } as CSSProperties;
  return (
    <div className="market-price-shelf" data-held={held || undefined} style={style} {...area}>
      <Wall hill={hill} willPay={willPay} />
      <div ref={track} className="market-price-edge">
        {numbersIn(min, max).map((n) => (
          <RulerNumber key={n} at={share(n)} under={[share(price), share(offer.fair), ...places]}>
            ${measure(n)}
          </RulerNumber>
        ))}
        <i className="market-price-fair">{!near && <span>fair</span>}</i>
      </div>
      {rivals.map((rival, i) => (
        <button
          key={rival.design.id}
          type="button"
          className="market-price-rival"
          style={
            {
              '--place': places[i],
              '--ticket': TICKET,
              '--off': rival.price > max ? 0 : (share(rival.price) - places[i]!) / TICKET,
            } as CSSProperties
          }
          aria-label={`Compare with ${rival.design.name} by ${rival.company.name}, $${measure(rival.price)}`}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => p.onRival(rival)}
        >
          <span className="market-price-phone">
            <ScalePhoto
              phone={{ ...rival, id: rival.design.id, name: rival.design.name, own: false }}
              side="front"
              pixels={PIXELS}
            />
          </span>
          <span className="market-price-ticket">
            {rival.design.name}
            <b className="figure">
              ${measure(rival.price)}
              {rival.price > max && ' \u2192'}
            </b>
          </span>
        </button>
      ))}
      <span className="market-price-own" aria-hidden>
        <span className="market-price-phone">
          <ScalePhoto
            phone={{ id: design.id, name: design.name, design, company, own: true }}
            side="front"
            pixels={PIXELS}
          />
        </span>
      </span>
      <div
        className="market-price-thumb"
        role="slider"
        tabIndex={0}
        aria-label="Price in the shop"
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={price}
        aria-valuetext={`$${measure(price)}`}
        onKeyDown={onKeyDown}
      />
    </div>
  );
}

/** A quiet click each time the phone passes something that stands on the shelf. */
function useClicks(price: number, held: boolean, marks: readonly number[]) {
  const passed = marks.filter((mark) => price >= mark).length;
  const last = useRef(passed);
  useEffect(() => {
    if (last.current !== passed && held) sound('tick');
    last.current = passed;
  }, [passed, held]);
}

import { type CSSProperties, useMemo } from 'react';
import type { Cents, Range } from '../../../business';
import { type Hill, skyOver } from './hill';
import { areaOf, FIELD, lineOf } from './paths';

/** Where the line of phones that are wanted begins, as a share of the height. Its words stand over it. */
const CROWD = 0.82;

/**
 * What every price on the dial would bring, from the worst to the best that can be expected: red where money is
 * lost, and the line of phones that are wanted, falling as the price goes up. No price is marked as the right one,
 * as nobody knows it. Between the two upright lines lies what the buyers may be ready to pay. It stands still while
 * the dial moves.
 */
export function Wall({ hill, willPay }: { hill: Hill; willPay: Range }) {
  const drawn = useMemo(() => {
    const { min, max, spots } = hill;
    const sky = skyOver(hill);
    const x = (price: number) => ((price - min) / (max - min)) * FIELD;
    const y = (cents: Cents) =>
      ((sky.high - Math.max(sky.low, cents)) / (sky.high - sky.low)) * FIELD;
    const line = (at: keyof Range, limit = (cents: Cents) => cents) =>
      spots.map((s) => [x(s.price), y(limit(s.profit[at]))] as const);
    const most = Math.max(...spots.map((s) => s.phones.middle), 1);
    const crowd = (phones: number) => FIELD * (1 - (phones / most) * CROWD);
    const ground = y(0);
    return {
      ground,
      lost: areaOf(
        line('low', (cents) => Math.min(0, cents)),
        ground,
      ),
      unsure: areaOf(line('high'), line('low')),
      from: Math.max(0, x(willPay.low)),
      to: Math.min(FIELD, x(willPay.high)),
      wanted: lineOf(spots.map((s) => [x(s.price), crowd(s.phones.middle)] as const)),
    };
  }, [hill, willPay]);
  return (
    <div className="market-price-wall">
      <svg viewBox={`0 0 ${FIELD} ${FIELD}`} preserveAspectRatio="none" aria-hidden>
        <rect
          className="market-price-pays"
          x={drawn.from}
          y={0}
          width={Math.max(0.6, drawn.to - drawn.from)}
          height={FIELD}
        />
        <path className="market-price-unsure" d={drawn.unsure} />
        <path className="market-price-lost" d={drawn.lost} />
        <path className="market-price-ground" d={`M0 ${drawn.ground}H${FIELD}`} />
        <path className="market-price-wanted" d={drawn.wanted} />
      </svg>
      <span className="market-price-word">phones wanted</span>
      <span
        className="market-price-may"
        style={{ left: `${(drawn.from + drawn.to) / 2}%` } as CSSProperties}
      >
        they may pay
      </span>
    </div>
  );
}

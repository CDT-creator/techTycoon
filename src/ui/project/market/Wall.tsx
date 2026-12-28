import { useMemo } from 'react';
import type { Cents, Range } from '../../../business';
import { measure } from '../../kit';
import { type Hill, skyOver } from './hill';
import { areaOf, FIELD, lineOf } from './paths';

/** Where the line of phones that are wanted begins, as a share of the height. Its words stand over it. */
const CROWD = 0.82;

/**
 * What every price on the dial would bring: a hill of profit with its best place marked, red where money is
 * lost, and the line of phones that are wanted, falling as the price goes up. It stands still while the dial moves.
 */
export function Wall({ hill }: { hill: Hill }) {
  const { best } = hill;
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
      won: areaOf(
        line('middle', (cents) => Math.max(0, cents)),
        ground,
      ),
      lost: areaOf(
        line('middle', (cents) => Math.min(0, cents)),
        ground,
      ),
      unsure: areaOf(line('high'), line('low')),
      edge: lineOf(line('middle')),
      wanted: lineOf(spots.map((s) => [x(s.price), crowd(s.phones.middle)] as const)),
      best: { left: `${x(best.price)}%`, top: `${y(best.profit.middle)}%` },
    };
  }, [hill, best]);
  return (
    <div className="market-price-wall">
      <svg viewBox={`0 0 ${FIELD} ${FIELD}`} preserveAspectRatio="none" aria-hidden>
        <path className="market-price-won" d={drawn.won} />
        <path className="market-price-lost" d={drawn.lost} />
        <path className="market-price-unsure" d={drawn.unsure} />
        <path className="market-price-ground" d={`M0 ${drawn.ground}H${FIELD}`} />
        <path className="market-price-wanted" d={drawn.wanted} />
        <path className="market-price-profit" d={drawn.edge} />
      </svg>
      <span className="market-price-word">phones wanted</span>
      <span className="market-price-best" style={drawn.best}>
        <i />
        {best.profit.middle > 0 ? 'Most profit' : 'Least loss'} at{' '}
        <b className="figure">${measure(best.price)}</b>
      </span>
    </div>
  );
}

import { type CSSProperties, type ReactNode, useId } from 'react';
import type { Cents, Range } from '../../../business';
import { type Bill, earnedAt, paidAt } from './bill';
import './money.css';
import { areaOf, FIELD, hump, lineOf } from './paths';

export interface MoneyPictureProps {
  bill: Bill;
  /** Phones that may be wanted: the hill at the foot. */
  phones: Range;
  /** Phones at the right edge and money at the upper one. */
  most: number;
  top: Cents;
  /** What is seen in it, for those who cannot. */
  label: string;
  /** Where there is room for them: words for the four things in it. */
  words?: Partial<Record<'paid' | 'earned' | 'back' | 'hill', ReactNode>>;
}

/** How high the hill of possible sales may rise. */
const HILL = 40;

/**
 * Money out against phones sold: one line for what is paid, one for what comes in, red between them until
 * the money is back and green from there. At the foot lie the sales that are possible, highest where they
 * are likely, in the same colours: how much of the hill is green is how good the bet is.
 */
export function MoneyPicture({ bill, phones, most, top, label, words = {} }: MoneyPictureProps) {
  const clip = useId();
  const x = (n: number) => (Math.min(most, n) / most) * FIELD;
  const y = (cents: Cents) => FIELD - (cents / top) * FIELD;
  const paid = (n: number) => [x(n), y(paidAt(bill, n))] as const;
  const earned = (n: number) => [x(n), y(earnedAt(bill, n))] as const;

  const last = Math.min(most, bill.units);
  const back = Math.min(last, bill.back ?? last);
  const sold = Math.min(phones.middle, last);
  const won = earnedAt(bill, sold) >= paidAt(bill, sold);
  const hill = hump(
    { low: x(phones.low), middle: x(phones.middle), high: x(phones.high) },
    FIELD,
    FIELD - HILL,
  );
  const zones = [
    { id: 'lost', from: 0, to: x(back) },
    { id: 'won', from: x(back), to: x(last) },
    // Wanted, but there is nothing left to sell them.
    { id: 'missed', from: x(last), to: FIELD },
  ];
  const places = {
    paid: paid(0),
    earned: earned(most),
    back: earned(back),
    hill: [x(phones.high), FIELD],
  } as const;
  const at = ([left, up]: readonly [number, number]) =>
    ({ left: `${left}%`, top: `${Math.max(0, up)}%` }) as CSSProperties;

  return (
    <div className="market-bill" role="img" aria-label={label}>
      <svg viewBox={`0 0 ${FIELD} ${FIELD}`} preserveAspectRatio="none" aria-hidden>
        <path
          className="market-bill-lost"
          d={areaOf([paid(0), paid(back)], [earned(0), earned(back)])}
        />
        <path
          className="market-bill-won"
          d={areaOf([earned(back), earned(last)], [paid(back), paid(last)])}
        />
        {zones.map(({ id, from, to }) => (
          <g key={id}>
            <clipPath id={`${clip}${id}`}>
              <rect x={from} y={0} width={Math.max(0, to - from)} height={FIELD} />
            </clipPath>
            <path className={`market-bill-hill-${id}`} d={hill} clipPath={`url(#${clip}${id})`} />
          </g>
        ))}
        <path className="market-bill-paid" d={lineOf([paid(0), paid(most)])} />
        {/* Beyond the last phone there is nothing to sell, so the line runs level. */}
        <path className="market-bill-earned" d={lineOf([earned(0), earned(last), earned(most)])} />
        <path className="market-bill-gap" data-won={won} d={lineOf([paid(sold), earned(sold)])} />
      </svg>
      {bill.back !== null && bill.back <= most && (
        <i className="market-bill-back" style={at(places.back)} />
      )}
      {Object.entries(words).map(([id, word]) => (
        <span
          key={id}
          className="market-bill-word"
          data-line={id}
          style={at(places[id as keyof typeof places])}
        >
          {word}
        </span>
      ))}
    </div>
  );
}

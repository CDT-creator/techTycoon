import type { CSSProperties } from 'react';
import type { PhoneDesign } from '../../../design/types';
import { signed } from '../../kit';
import { Face } from '../sheet/Face';
import { gainsOf } from './featuresSums';
import './features.css';

interface BuyersProps {
  /** What the phone is held up against: "a code". */
  against: string;
  /** The phone without what the page is about. */
  before: PhoneDesign;
  after: PhoneDesign;
}

/** A gain this large fills the bar. */
const MUCH = 0.35;
/** Smaller than this it reads as nothing. */
const NOTHING = 0.005;

/** Five people and what a choice is worth to each of them, in points of Fit out of 4. */
export function Buyers({ against, before, after }: BuyersProps) {
  const gains = gainsOf(before, after);
  return (
    <section className="buyers">
      <h3>
        What it adds to the fit <small>out of 4, against {against}</small>
      </h3>
      {gains.every(({ gain }) => Math.abs(gain) < NOTHING) ? (
        <p className="features-note">
          {JSON.stringify(before) === JSON.stringify(after)
            ? 'Nothing is added so far. Choose more, and this says who likes it.'
            : `Nobody chooses a phone of ${after.year} for this.`}
        </p>
      ) : (
        <ul>
          {gains.map(({ buyer, gain }) => (
            <li key={buyer.id} data-loses={gain <= -NOTHING || undefined}>
              <Face id={buyer.id} round />
              <b className="figure">{signed(gain, (n) => n.toFixed(2))}</b>
              <i style={{ '--gain': Math.min(1, Math.abs(gain) / MUCH) } as CSSProperties} />
              <span>{buyer.name.split(' ')[0]}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

import type { CSSProperties } from 'react';
import type { PhoneDesign } from '../../../design/types';
import { signed } from '../../kit';
import { Face } from '../sheet/Face';
import { gainsOf } from './featuresSums';
import './features.css';

interface BuyersProps {
  title: string;
  /** The phone without what the page is about. */
  before: PhoneDesign;
  after: PhoneDesign;
}

/** A gain this large fills the bar. */
const MUCH = 0.35;

/** Five people and what a choice is worth to each of them, in points of Fit out of 4. */
export function Buyers({ title, before, after }: BuyersProps) {
  return (
    <section className="buyers" aria-label={title}>
      <h3>{title}</h3>
      <ul>
        {gainsOf(before, after).map(({ buyer, gain }) => (
          <li key={buyer.id} data-loses={gain < -0.005 || undefined}>
            <Face id={buyer.id} round />
            <b className="figure">{signed(gain, (n) => n.toFixed(2))}</b>
            <i style={{ '--gain': Math.min(1, Math.abs(gain) / MUCH) } as CSSProperties} />
            <span>{buyer.name.split(' ')[0]}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

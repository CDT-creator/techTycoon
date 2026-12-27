import type { ReactNode } from 'react';
import { cx, measure, signed, money } from '../../kit';
import { useUnits } from '../../design/units';
import { usePeek } from '../../kit/peek';
import { type Draw, workIn } from './featuresSums';
import './features.css';

interface FeatureProps {
  id: string;
  name: string;
  /** What it gives and what it takes, then who would miss it. */
  blurb: string;
  who?: string;
  on: boolean;
  /** What having it costs, against not having it. */
  draw: Draw;
  picture: ReactNode;
  /** Why it cannot be added. */
  blocked?: string;
  /** Trouble it would bring, though it can be added. */
  trouble?: string;
  onFlip(): void;
}

/** Something a phone has or has not: a picture, a switch, and its bill. */
export function Feature(p: FeatureProps) {
  const blocked = !p.on && p.blocked;
  const flip = () => !blocked && p.onFlip();
  const { skipClick, ...peek } = usePeek(flip, p.id);
  const { space, cost, thicker } = p.draw;
  const { thick } = useUnits();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={p.on}
      aria-disabled={blocked ? true : undefined}
      className={cx('feature', p.on && 'feature-on')}
      {...peek}
      onClick={() => !skipClick?.() && flip()}
    >
      <span className="feature-pic" aria-hidden>
        {p.picture}
      </span>
      <span className="feature-text">
        <b>{p.name}</b>
        <span className="feature-draw figure">
          {Math.abs(space) >= 0.005 && <span>{signed(space, (n) => measure(n, 0.01, 'cm³'))}</span>}
          <span>{Math.abs(cost) < 0.005 ? 'Free' : signed(cost, money)}</span>
          {workIn(p.draw).map((text) => (
            <span key={text}>{text}</span>
          ))}
          {thicker > 0.05 && <span data-over>{`body +${thick(thicker)}`}</span>}
        </span>
      </span>
      <i className="k-switch" />
      <span className="feature-blurb">
        {(blocked || (!p.on && p.trouble)) && <em>{blocked || p.trouble}. </em>}
        {p.blurb} {p.who}
      </span>
    </button>
  );
}

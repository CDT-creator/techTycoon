import { Check } from 'lucide-react';
import { type CSSProperties, memo } from 'react';
import { Icon, onColour } from '../kit';
import { deepen } from '../usePhone';
import { CompanyMark } from './CompanyMark';
import { ScalePhoto } from './Photo';
import { figuresOf, type Phone } from './phones';
import { review } from './reviews';

interface PosterProps {
  phone: Phone;
  chosen: boolean;
  /** Already in the comparison, so it cannot be chosen again. */
  fixed?: boolean;
  onPick(id: string): void;
}

/** One phone as a small advert, on the colour of its own photo set. */
export const Poster = memo(
  function Poster({ phone, chosen, fixed, onPick }: PosterProps) {
    const { design, company, about } = phone;
    const figures = figuresOf(design);
    const { wall } = deepen(design.backdrop);
    const style = { '--set': wall, '--on-set': onColour(wall) } as CSSProperties;
    return (
      <button
        type="button"
        className="compare-poster"
        style={style}
        aria-pressed={chosen}
        aria-disabled={fixed || undefined}
        onClick={() => !fixed && onPick(phone.id)}
      >
        <span className="compare-poster-text">
          <span className="compare-poster-name">{phone.name}</span>
          {company && (
            <span className="compare-poster-maker">
              <CompanyMark company={company} size={15} />
              <span>
                {company.name}, {design.year}
              </span>
            </span>
          )}
          <span className="compare-poster-about">{about ?? review(figures).line}</span>
        </span>
        <span className="compare-poster-photo">
          <ScalePhoto phone={phone} side="back" pixels={760} />
        </span>
        <span className="compare-poster-score figure">
          {figures.overall.value}
          <span className="visually-hidden"> out of 100</span>
        </span>
        {chosen && (
          <span className="compare-poster-check">
            <Icon of={Check} size={18} />
            {fixed && <span>In this comparison</span>}
          </span>
        )}
      </button>
    );
  },
  // Lists hand over a new wrapper for the same phone each time.
  (a, b) =>
    a.phone.design === b.phone.design &&
    a.phone.company === b.phone.company &&
    a.chosen === b.chosen &&
    a.fixed === b.fixed &&
    a.onPick === b.onPick,
);

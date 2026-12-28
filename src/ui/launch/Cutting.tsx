import { useState } from 'react';
import { sound } from '../../audio';
import type { Cure, Piece, Place } from '../../business';
import { imperial } from '../../design/engineering';
import { useGame } from '../../state/store';
import { money, signed } from '../kit';
import { HowItCame } from './HowItCame';
import { PaperMark } from './PaperMark';

export interface CuttingProps {
  piece: Piece;
  /** The change that would have helped most, where one is known. */
  cure?: Cure | null | undefined;
  onPlace?: ((place: Place, piece: Piece) => void) | undefined;
}

const points = (n: number) => n.toFixed(2);

/** One review, cut out of its paper: its head, what it gives, what it says, and the one line behind it. */
export function Cutting({ piece, cure, onPlace }: CuttingProps) {
  const [asked, setAsked] = useState(false);
  const metric = useGame((s) => s.settings.units === 'metric');
  const { paper, part, mark, headline, text, cause } = piece;
  const { place } = cause;
  const words = (said: string) => (metric ? said : imperial(said));
  return (
    <div className="cutting" data-paper={paper.id}>
      <article aria-label={paper.name}>
        <header>
          <PaperMark id={paper.id} />
          <div>
            <b>{paper.name}</b>
            <small>{paper.motto}</small>
          </div>
          <button
            type="button"
            className="cutting-mark"
            aria-label={`${part.name}: ${mark.toFixed(1)} of ${part.most}. How it came about`}
            onClick={() => {
              sound('open');
              setAsked(true);
            }}
          >
            <strong className="figure">{mark.toFixed(1)}</strong>
            <span>
              of {part.most}
              <small>{part.name}</small>
            </span>
          </button>
        </header>
        <h3>{words(headline)}</h3>
        <p>{words(text.join(' '))}</p>
        <footer>
          <b className="figure" data-bad={cause.effect < 0 || undefined}>
            {signed(cause.effect, points)}
          </b>
          <span>
            {words(cause.text)}
            {cure && (
              <small>
                {words(cure.what)} would have added {points(cure.gain)}
                {cure.cost > 0 ? ` for ${money(cure.cost / 100)} a phone.` : ', and cost nothing.'}
              </small>
            )}
          </span>
          {place && onPlace && (
            <button type="button" className="cutting-place" onClick={() => onPlace(place, piece)}>
              Do it better
            </button>
          )}
        </footer>
      </article>
      <HowItCame piece={piece} open={asked} onClose={() => setAsked(false)} />
    </div>
  );
}

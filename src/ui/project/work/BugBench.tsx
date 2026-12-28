import type { Bug, LabSheet } from '../../../business';
import { objects } from '../../lab/objects';
import { useWords } from '../useJob';
import './bugs.css';
import { GRAVE, span } from './labWords';

interface BugBenchProps {
  sheet: LabSheet;
  /** Those with a tag so far. */
  shown: number;
  chosen: Bug | undefined;
  /** Whether the player found it, and not the lab. */
  own: boolean;
}

/** The bug that is looked at, in one sentence, and how many there are: those with a name, and those that hide. */
export function BugBench({ sheet, shown, chosen, own }: BugBenchProps) {
  const words = useWords();
  const { known, hidden } = sheet;
  return (
    <div className="bench-bugs">
      {chosen && (
        <article key={chosen.id} className="bug-card" data-grave={own ? undefined : chosen.grave}>
          <h3>{chosen.name}</h3>
          <small>{own ? 'You found it, and it is mended' : GRAVE[chosen.grave]}</small>
          <p>{words(chosen.text)}</p>
        </article>
      )}
      <figure className="bug-count">
        <div aria-hidden>
          {known.map(({ id }, i) => (
            <img key={id} src={objects.bug} alt="" data-out={i >= shown || undefined} />
          ))}
          {Array.from({ length: hidden.high }, (_, i) => (
            <i key={i} data-maybe={i >= hidden.low || undefined}>
              ?
            </i>
          ))}
        </div>
        <figcaption>
          {known.length} with a name
          {hidden.high > 0 && `, ${span(hidden)} without one`}. A round finds about half of what
          hides.
        </figcaption>
      </figure>
    </div>
  );
}

import { Package, PackageOpen, Pencil, Scale } from 'lucide-react';
import type { Ref } from 'react';
import type { Figures } from '../../design/engineering';
import { Icon, ScoreDial } from '../kit';
import type { Review } from './reviews';

export interface SummaryActions {
  edit(): void;
  box(): void;
  unbox(): void;
  compare(): void;
}

/** What can be done with this phone. Always in view. */
export function Actions({ actions }: { actions: SummaryActions }) {
  return (
    <div className="device-actions">
      <button type="button" data-main onClick={actions.edit}>
        <Icon of={Pencil} size={22} />
        Edit
      </button>
      <button type="button" onClick={actions.box}>
        <Icon of={Package} size={22} />
        Box
      </button>
      <button type="button" onClick={actions.unbox}>
        <Icon of={PackageOpen} size={22} />
        Unbox
      </button>
      <button type="button" onClick={actions.compare}>
        <Icon of={Scale} size={22} />
        Compare
      </button>
    </div>
  );
}

interface SummaryProps {
  ref?: Ref<HTMLDivElement>;
  figures: Figures;
  review: Review;
}

/** How good it is, in a number, a word and a line. */
export function Summary({ ref, figures, review }: SummaryProps) {
  return (
    <div ref={ref} className="device-score">
      <ScoreDial value={figures.overall.value} label="Overall score" size={68} />
      <div>
        <p className="device-word">{review.word}</p>
        <p className="device-line">{review.line}</p>
      </div>
    </div>
  );
}

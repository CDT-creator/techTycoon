import { ChevronDown } from 'lucide-react';
import { type CSSProperties, memo, useId, useState } from 'react';
import { sound } from '../../../../audio';
import type { Figures, Score, ScoreId } from '../../../../design/engineering';
import { Icon, ReasonList, SectionHeading } from '../../../kit';

const NAMES: Record<ScoreId, string> = {
  speed: 'Speed',
  screen: 'Screen',
  camera: 'Camera',
  battery: 'Battery',
  build: 'Build',
  comfort: 'Comfort',
  extras: 'Extras',
};
const ORDER = Object.keys(NAMES) as ScoreId[];

/** Seven scores. Each opens to show every point it won or lost, and why. */
export const Scores = memo(function Scores({ scores }: { scores: Figures['scores'] }) {
  // The weakest starts open: it is the one worth reading.
  const [open, setOpen] = useState<ScoreId | null>(() =>
    ORDER.reduce((a, b) => (scores[b].value < scores[a].value ? b : a)),
  );
  return (
    <section className="design-stack">
      <SectionHeading title="Scores" hint="Tap one to see where its points come from." />
      <div className="design-scores">
        {ORDER.map((id) => (
          <Row
            key={id}
            label={NAMES[id]}
            score={scores[id]}
            open={open === id}
            onToggle={() => {
              sound('tap');
              setOpen(open === id ? null : id);
            }}
          />
        ))}
      </div>
    </section>
  );
});

interface RowProps {
  label: string;
  score: Score;
  open: boolean;
  onToggle(): void;
}
function Row({ label, score, open, onToggle }: RowProps) {
  const id = useId();
  return (
    <div className="design-score-row" data-open={open || undefined}>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={onToggle}>
        <span>{label}</span>
        <i style={{ '--at': score.value / 100 } as CSSProperties} />
        <b className="figure">{score.value}</b>
        <Icon of={ChevronDown} size={20} />
      </button>
      <div id={id}>{open && <ReasonList reasons={score.reasons} />}</div>
    </div>
  );
}

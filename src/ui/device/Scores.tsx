import { ChevronDown } from 'lucide-react';
import { type CSSProperties, useId, useState } from 'react';
import { sound } from '../../audio';
import type { Figures, ScoreId } from '../../design/engineering';
import { Icon, ReasonList, SectionHeading } from '../kit';
import { scoreIds, scoreNames } from './phones';

/** Every score as a bar. Tapping one shows what it is made of. */
export function Scores({ figures, year }: { figures: Figures; year: number }) {
  const [open, setOpen] = useState<ScoreId | null>(null);
  return (
    <section className="device-section">
      <SectionHeading
        title="Scores"
        hint={`Against other phones of ${year}. Tap one to see why.`}
      />
      <div className="device-scores">
        {scoreIds.map((id) => (
          <ScoreRow
            key={id}
            id={id}
            figures={figures}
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
}

interface ScoreRowProps {
  id: ScoreId;
  figures: Figures;
  open: boolean;
  onToggle(): void;
}

function ScoreRow({ id, figures, open, onToggle }: ScoreRowProps) {
  const panel = useId();
  const { value, reasons } = figures.scores[id];
  return (
    <div className="device-score-row">
      <button type="button" aria-expanded={open} aria-controls={panel} onClick={onToggle}>
        <span>{scoreNames[id]}</span>
        <i style={{ '--at': value / 100 } as CSSProperties} />
        <span className="figure">{value}</span>
        <Icon of={ChevronDown} size={18} />
      </button>
      <div id={panel} hidden={!open}>
        {open && <ReasonList reasons={reasons} />}
      </div>
    </div>
  );
}

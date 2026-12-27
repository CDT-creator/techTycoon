import { TriangleAlert } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { type Choice, Icon, OptionGrid, type OptionGridProps, RestingContext } from '../kit';
import { RestHint } from './RestHint';
import { useOutcomes } from './useOutcomes';
import './family.css';

interface FamilyProps<T extends Choice> extends Omit<
  OptionGridProps<T>,
  'variant' | 'value' | 'onChange' | 'picture' | 'effects' | 'differences'
> {
  value: string;
  onPick(option: T): void;
  picture(option: T): ReactNode;
  /** Short facts about a choice: "Lasts 13.1 hours". */
  facts?(option: T): string[];
  /** Trouble it would bring, though it can still be chosen: "Needs more room inside". */
  trouble?(option: T): string | undefined;
}

/**
 * Alternatives, not steps: small pictures side by side, and a few lines that say what
 * a choice gives and what it takes. They speak of the one in use, or of the one a
 * finger rests on.
 */
export function Family<T extends Choice>({
  onPick,
  facts,
  trouble,
  picture,
  ...props
}: FamilyProps<T>) {
  const [resting, setResting] = useState<string | null>(null);
  const about = props.options.find((o) => o.id === (resting ?? props.value));
  const worry = about && trouble?.(about);
  const { effects, differences } = useOutcomes(
    props.options,
    props.value,
    props.year ?? Infinity,
    onPick,
  );
  return (
    <div className="lab-family">
      {about && (
        <div className="lab-family-says" data-resting={resting ? '' : undefined} aria-live="polite">
          <b>{about.name}</b>
          <p>{about.blurb}</p>
          {(facts || worry) && (
            <ul>
              {worry && <li data-worry>{worry}</li>}
              {facts?.(about).map((f) => (
                <li key={f} className="figure">
                  {f}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <RestHint />
      <RestingContext value={setResting}>
        <OptionGrid
          {...props}
          effects={(o) => effects(o.id)}
          differences={differences}
          variant="compact"
          quiet
          picture={(o) => <Flagged on={!!trouble?.(o)}>{picture(o)}</Flagged>}
          onChange={(_, o) => onPick(o)}
        />
      </RestingContext>
    </div>
  );
}

function Flagged({ on, children }: { on: boolean; children: ReactNode }) {
  return (
    <span className="lab-flagged">
      {children}
      {on && (
        <i>
          <Icon of={TriangleAlert} size={13} />
        </i>
      )}
    </span>
  );
}

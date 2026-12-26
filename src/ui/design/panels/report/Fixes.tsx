import { ArrowRight, Ban, CircleCheck, Lightbulb, TriangleAlert, Wrench } from 'lucide-react';
import { memo, useState } from 'react';
import { sound } from '../../../../audio';
import type { Problem } from '../../../../design/engineering';
import { Button, Icon, SectionHeading } from '../../../kit';
import { backdate, TOO_NEW } from '../../backdate';
import type { EditPhone } from '../../panel';
import { type SectionId, sectionOf } from '../../sectionIds';

interface FixesProps {
  problems: Problem[];
  name: string;
  edit: EditPhone;
  open(section: SectionId): void;
}

const LEVELS = {
  stop: { icon: Ban, said: 'Cannot be built' },
  warn: { icon: TriangleAlert, said: 'Buyers will mind' },
  tip: { icon: Lightbulb, said: 'Could be better' },
};
/** How many are shown before asking for the rest. Anything that stops the phone always is. */
const FEW = 4;

/** What engineering found, worst first, with the remedy one tap away. */
export const Fixes = memo(function Fixes({ problems, name, edit, open }: FixesProps) {
  const [all, setAll] = useState(false);
  const stops = problems.filter((p) => p.level === 'stop').length;
  const shown = all ? problems : problems.slice(0, Math.max(FEW, stops));
  const hidden = problems.length - shown.length;
  if (!problems.length)
    return (
      <p className="design-clear">
        <Icon of={CircleCheck} size={22} />
        Nothing to fix. The engineers have gone for lunch.
      </p>
    );
  return (
    <section className="design-stack">
      <SectionHeading title={stops ? 'Fix this first' : 'Worth fixing'} />
      <ul className="design-fixes" aria-live="polite">
        {shown.map((p) => (
          <Fix
            key={p.title}
            problem={p}
            onFix={() => {
              sound('success');
              edit(p.fix!.apply, `fix:${p.title}`, `Fixed ${name}: ${inSentence(p.fix!.label)}`);
            }}
            onSwap={() => {
              sound('success');
              const note = `Swapped the parts of ${name} that were not invented yet`;
              edit((d) => backdate(d, d.year), 'backdate', note);
            }}
            open={open}
          />
        ))}
      </ul>
      {hidden > 0 && <Button onClick={() => setAll(true)}>Show {hidden} more</Button>}
    </section>
  );
});

const inSentence = (label: string) => label[0]!.toLowerCase() + label.slice(1);

interface FixProps {
  problem: Problem;
  onFix(): void;
  /** The other way out when parts are too new: older ones. */
  onSwap(): void;
  open(section: SectionId): void;
}
function Fix(p: FixProps) {
  const { level, title, detail, group, fix } = p.problem;
  const { icon, said } = LEVELS[level];
  const section = sectionOf(group);
  return (
    <li data-level={level}>
      <Icon of={icon} size={22} />
      <div>
        <h3>
          <span className="visually-hidden">{said}: </span>
          {title}
        </h3>
        <p>{detail}</p>
        <div className="design-fix-actions">
          {fix && (
            <Button
              size="s"
              kind={level === 'stop' ? 'primary' : 'quiet'}
              icon={Wrench}
              onClick={p.onFix}
            >
              {fix.label}
            </Button>
          )}
          {title === TOO_NEW && (
            <Button size="s" onClick={p.onSwap}>
              Use older parts
            </Button>
          )}
          {!fix && section && (
            <Button size="s" iconEnd={ArrowRight} onClick={() => p.open(section)}>
              Take me there
            </Button>
          )}
        </div>
      </div>
    </li>
  );
}

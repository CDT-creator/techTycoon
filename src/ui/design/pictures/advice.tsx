import '../parts.css';
import { Ban, Lightbulb, TriangleAlert } from 'lucide-react';
import { useRef } from 'react';
import { sound } from '../../../audio';
import type { Problem } from '../../../design/engineering';
import type { PhoneDesign } from '../../../design/types';
import { Button, ChipRow, Icon } from '../../kit';
import { figuresOf } from '../figures';
import type { EditPhone } from '../panel';
import { inline } from '../words';

/** The parts of a panel, one shown at a time. They stay in reach while the rest scrolls. */
export function PartTabs<T extends string>({
  label,
  tabs,
  value,
  onChange,
}: {
  label: string;
  tabs: Record<T, string>;
  value: T;
  onChange(id: T): void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const change = (id: T) => {
    if (id === value) return;
    sound('tap');
    onChange(id);
    let panel = ref.current?.parentElement;
    while (panel && panel.scrollTop === 0) panel = panel.parentElement;
    if (panel) panel.scrollTop = 0;
  };
  const options = (Object.keys(tabs) as T[]).map((id) => ({ id, label: tabs[id] }));
  return (
    <div ref={ref} className="parts-tabs">
      <ChipRow label={label} options={options} value={value} onChange={change} />
    </div>
  );
}

const ICONS = { stop: Ban, warn: TriangleAlert, tip: Lightbulb };

/** What engineering has to say about the open panel, with the remedy one tap away. */
export function Advice({
  problems,
  edit,
  limit = 2,
}: {
  problems: Problem[];
  edit: EditPhone;
  limit?: number;
}) {
  if (!problems.length) return null;
  return (
    <ul className="parts-advice" aria-live="polite">
      {problems.slice(0, limit).map(({ level, title, detail, fix }) => (
        <li key={title} data-level={level}>
          <Icon of={ICONS[level]} size={20} />
          <div>
            <strong>{title}</strong>
            <p>{detail}</p>
          </div>
          {fix && (
            <Button
              kind="quiet"
              size="s"
              onClick={() => {
                sound('success');
                edit(fix.apply, `fix:${title}`, `Took advice: ${inline(fix.label)}`);
              }}
            >
              {fix.label}
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Problems of some menus. Anything can crowd the inside, so that one always counts. */
export const problemsIn = (design: PhoneDesign, ...groups: Problem['group'][]) =>
  figuresOf(design).problems.filter(
    (p) => groups.includes(p.group) || p.title === 'The insides do not fit',
  );

export const serious = (p: Problem) => p.level !== 'tip';

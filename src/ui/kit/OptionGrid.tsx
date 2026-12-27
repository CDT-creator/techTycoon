import { ArrowDownUp } from 'lucide-react';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { NotYet } from './NotYet';
import { type CardVariant, CostInUse, type Effect, OptionCard } from './OptionCard';
import { SectionHeading } from './SectionHeading';
import { cx, groupKeys, Icon, reveal, useStable } from './shared';
import { arrange, type Choice, type Sort, sortsFor } from './arrange';

export interface OptionGridProps<T extends Choice> {
  label: string;
  /** Catalogue entries can be passed straight in. */
  options: readonly T[];
  /** The id in use, or a list of ids when several may be on at once. */
  value: string | readonly string[];
  /** The card that was tapped. With a list of ids, add or remove it yourself. */
  onChange(id: string, option: T): void;
  picture?(option: T): ReactNode;
  /** Let the pictures run to the edges of their cards. */
  fill?: boolean;
  figure?(option: T): string;
  /** What choosing it would give and take. Hand back the same list while nothing changes. */
  effects?(option: T): readonly Effect[] | undefined;
  /** Heading to group the card under. */
  section?(option: T): string;
  /** Technology year. Anything later goes in the "not yet" drawer. */
  year?: number;
  /** A reason when the option does not fit this design. */
  disabled?(option: T): string | false | undefined;
  /** Extra ways to sort, after cheapest and newest. */
  sorts?: Sort<T>[];
  /** Leave out the line that says what a compact card does, where the screen says it. */
  quiet?: boolean;
  /** `tall` two across, `wide` one across, `compact` three across. */
  variant?: CardVariant;
  /** Start scrolled to the card in use. For the long list a panel opens with. */
  startAtChosen?: boolean;
}

export function OptionGrid<T extends Choice>(props: OptionGridProps<T>) {
  const { label, options, value, year = Infinity, variant = 'tall' } = props;
  const [sortId, setSort] = useState('');
  const root = useRef<HTMLDivElement>(null);
  // After layout effects, so a Sheet around it has its size.
  useEffect(() => {
    const card = root.current?.querySelector<HTMLElement>('.k-card[aria-checked=true]');
    if (props.startAtChosen && card) reveal(card);
    // Only when it first appears; after that the player is in charge.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const several = typeof value !== 'string';
  const chosen = useMemo(() => new Set(several ? value : [value]), [several, value]);
  const sorts = useMemo(() => sortsFor(options, props.sorts), [options, props.sorts]);
  const sort = sorts.find((s) => s.id === sortId);
  const later = options.filter((o) => (o.year ?? 0) > year && !chosen.has(o.id));
  const sections = arrange(options, {
    year,
    sort,
    section: props.section,
    chosen,
    showLocked: false,
  });

  const onPick = useStable((id: string) => {
    const option = options.find((o) => o.id === id);
    if (option) props.onChange(id, option);
  });
  const inUse = several ? 0 : (options.find((o) => o.id === value)?.cost ?? 0);
  const priced = options.some((o) => o.cost !== options[0]?.cost);
  const first = sections[0]?.options[0]?.id;
  const tabStop = sections.some((s) => s.options.some((o) => chosen.has(o.id)))
    ? [...chosen][0]
    : first;

  return (
    <div ref={root} className="k-options">
      {options.length - later.length > 6 && sorts.length > 0 && (
        <div className="k-options-tools">
          <SortPicker sorts={sorts} value={sortId} onChange={setSort} />
        </div>
      )}
      <div
        role={several ? 'group' : 'radiogroup'}
        aria-label={label}
        onKeyDown={(e) => groupKeys(e, !several)}
      >
        <CostInUse value={inUse}>
          {variant === 'compact' && !several && !props.quiet && (
            <Caption options={options} value={value} />
          )}
          {sections.map((s) => (
            <div key={s.title} className="k-options-section">
              {s.title && <SectionHeading title={s.title} small />}
              <div className={cx('k-grid', `k-grid-${variant}`)}>
                {s.options.map((o) => (
                  <OptionCard
                    key={o.id}
                    id={o.id}
                    name={o.name}
                    blurb={o.blurb}
                    cost={priced ? o.cost : undefined}
                    picture={props.picture?.(o)}
                    fill={props.fill}
                    figure={props.figure?.(o)}
                    effects={props.effects?.(o)}
                    selected={chosen.has(o.id)}
                    disabled={props.disabled?.(o) || undefined}
                    variant={variant}
                    several={several}
                    tabIndex={several || o.id === tabStop ? 0 : -1}
                    onPick={onPick}
                  />
                ))}
              </div>
            </div>
          ))}
        </CostInUse>
      </div>
      <NotYet items={later.map((o) => ({ ...o, year: o.year ?? 0 }))} />
    </div>
  );
}

/** Says what the chosen compact card does. Sized for the longest, so nothing moves. */
function Caption({ options, value }: { options: readonly Choice[]; value: string }) {
  if (!options.some((o) => o.blurb)) return null;
  return (
    <p className="k-caption">
      {options.map((o) => (
        <span key={o.id} data-on={o.id === value || undefined}>
          {o.blurb}
        </span>
      ))}
    </p>
  );
}

function SortPicker<T>({
  sorts,
  value,
  onChange,
}: {
  sorts: Sort<T>[];
  value: string;
  onChange(id: string): void;
}) {
  return (
    <label className="k-sort">
      <Icon of={ArrowDownUp} size={16} />
      <span className="visually-hidden">Sort by</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Suggested</option>
        {sorts.map((s) => (
          <option key={s.id} value={s.id}>
            {s.label}
          </option>
        ))}
      </select>
    </label>
  );
}

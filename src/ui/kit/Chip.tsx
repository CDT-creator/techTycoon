import type { LucideIcon } from 'lucide-react';
import { type ComponentProps, useLayoutEffect, useRef } from 'react';
import type { Hex } from '../../design/types';
import { centreIn, cx, groupKeys, Icon, useEdges } from './shared';

export interface ChipProps extends ComponentProps<'button'> {
  selected?: boolean;
  icon?: LucideIcon;
  /** A small dot of colour before the words. */
  swatch?: Hex;
}

export function Chip({ selected, icon, swatch, className, children, ...rest }: ChipProps) {
  return (
    <button
      type="button"
      className={cx('k-chip', className)}
      data-on={selected || undefined}
      aria-pressed={rest.role ? undefined : selected}
      {...rest}
    >
      {icon && <Icon of={icon} size={18} />}
      {swatch && <i className="k-chip-dot" style={{ background: swatch }} />}
      <span>{children}</span>
    </button>
  );
}

export interface ChipOption<T extends string = string> {
  id: T;
  label: string;
  icon?: LucideIcon;
  swatch?: Hex;
}
export interface ChipRowProps<T extends string> {
  label: string;
  options: ChipOption<T>[];
  value: T;
  onChange(id: T): void;
  /** Use several lines instead of scrolling sideways. */
  wrap?: boolean;
}

/** One choice out of several short words. */
export function ChipRow<T extends string>({
  label,
  options,
  value,
  onChange,
  wrap,
}: ChipRowProps<T>) {
  const row = useRef<HTMLDivElement>(null);
  const settled = useRef(false);
  useEdges(row);
  useLayoutEffect(() => {
    const on = row.current?.querySelector<HTMLElement>('[data-on]');
    if (on && !wrap) centreIn(row.current!, on, settled.current);
    settled.current = true;
  }, [value, wrap]);
  const tabStop = options.some((o) => o.id === value) ? value : options[0]?.id;
  return (
    <div
      ref={row}
      className={cx('k-chips', wrap ? 'k-chips-wrap' : 'k-scroller')}
      role="radiogroup"
      aria-label={label}
      onKeyDown={groupKeys}
    >
      {options.map((o) => (
        <Chip
          key={o.id}
          data-item
          role="radio"
          aria-checked={o.id === value}
          tabIndex={o.id === tabStop ? 0 : -1}
          selected={o.id === value}
          icon={o.icon}
          swatch={o.swatch}
          onClick={() => onChange(o.id)}
        >
          {o.label}
        </Chip>
      ))}
    </div>
  );
}

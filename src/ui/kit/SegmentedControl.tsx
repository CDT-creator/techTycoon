import type { LucideIcon } from 'lucide-react';
import type { CSSProperties } from 'react';
import { groupKeys, Icon } from './shared';

export interface Segment<T extends string = string> {
  id: T;
  label: string;
  icon?: LucideIcon;
}
export interface SegmentedControlProps<T extends string> {
  label: string;
  /** Two to five, with short labels. Use ChipRow for more. */
  options: Segment<T>[];
  value: T;
  onChange(id: T): void;
}

/** A few equal choices side by side with a marker that slides between them. */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const at = options.findIndex((o) => o.id === value);
  const style = { '--count': options.length, '--at': Math.max(at, 0) } as CSSProperties;
  return (
    <div className="k-seg" style={style} role="radiogroup" aria-label={label} onKeyDown={groupKeys}>
      {at >= 0 && <i className="k-seg-marker" />}
      {options.map((o, i) => (
        <button
          key={o.id}
          type="button"
          data-item
          role="radio"
          aria-checked={i === at}
          tabIndex={i === Math.max(at, 0) ? 0 : -1}
          onClick={() => onChange(o.id)}
        >
          {o.icon && <Icon of={o.icon} size={18} />}
          <span>{o.label}</span>
        </button>
      ))}
    </div>
  );
}

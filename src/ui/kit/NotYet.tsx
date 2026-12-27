import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import locked from '../../assets/objects/locked.webp';
import { sound } from '../../audio';
import { Icon } from './shared';

export interface Coming {
  id: string;
  name: string;
  year: number;
  blurb?: string;
}

/** The one kind of lock there is: things that have not been invented yet, and when they will be. */
export function NotYet({ items }: { items: readonly Coming[] }) {
  const [open, setOpen] = useState(false);
  if (!items.length) return null;
  const next = [...items].sort((a, b) => a.year - b.year);
  const first = next[0]!;
  return (
    <div className="k-later" data-open={open || undefined}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          sound(open ? 'close' : 'lock');
          setOpen(!open);
        }}
      >
        <img src={locked} alt="" />
        <span>
          <b>Not yet</b>
          <small>
            {next.length > 1
              ? `${next.length} more to come. Next: ${first.name}, ${first.year}`
              : `${first.name} arrives in ${first.year}`}
          </small>
        </span>
        <Icon of={ChevronDown} size={18} />
      </button>
      {open && (
        <ul>
          {next.map((o) => (
            <li key={o.id}>
              <b className="figure">{o.year}</b>
              <span>
                {o.name}
                {o.blurb && <small>{o.blurb}</small>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

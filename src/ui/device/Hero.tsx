import { ArrowLeft, Copy, Trash2 } from 'lucide-react';
import type { CSSProperties, Ref } from 'react';
import { sound } from '../../audio';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import { IconButton } from '../kit';
import { captionFor, type ProductView, views } from './captions';
import { CompanyMark } from './CompanyMark';
import type { Units } from './spec';

interface HeroTitleProps {
  ref: Ref<HTMLDivElement>;
  design: PhoneDesign;
  onBack(): void;
  onDuplicate(): void;
  onScrap(): void;
}

/** The name of the phone, set like the headline of an advert. */
export function HeroTitle({ ref, design, onBack, onDuplicate, onScrap }: HeroTitleProps) {
  const company = useGame((s) => s.company);
  const name = design.name.trim() || 'Unnamed phone';
  return (
    <header ref={ref} className="device-top">
      <nav className="device-bar" aria-label="Phone">
        <IconButton label="Go back" icon={ArrowLeft} onClick={onBack} />
        <span className="device-bar-name" aria-hidden>
          {name}
        </span>
        <IconButton label="Duplicate" icon={Copy} onClick={onDuplicate} />
        <IconButton label="Scrap" icon={Trash2} onClick={onScrap} />
      </nav>
      <div className="device-title">
        {company && (
          <p className="device-maker">
            <CompanyMark company={company} size={16} />
            {company.name}
          </p>
        )}
        <h1 style={{ '--length': Math.max(6, name.length) } as CSSProperties}>{name}</h1>
        {design.tagline && <p className="device-tagline">{design.tagline}</p>}
      </div>
    </header>
  );
}

interface HeroToolsProps {
  ref: Ref<HTMLDivElement>;
  design: PhoneDesign;
  units: Units;
  view: ProductView;
  onView(view: ProductView): void;
}

/** What can be seen from here, and the other places to stand. */
export function HeroTools({ ref, design, units, view, onView }: HeroToolsProps) {
  return (
    <div ref={ref} className="device-tools" data-close={view === 'camera' || undefined}>
      <p className="device-caption" role="status">
        <span key={view}>{captionFor(view, design, units)}</span>
      </p>
      <div className="device-views" role="group" aria-label="View">
        {views.map((v) => (
          <button
            key={v.id}
            type="button"
            aria-pressed={v.id === view}
            onClick={() => {
              const again = v.id === view && v.id === 'inside';
              sound(v.id === 'inside' && !again ? 'open' : 'tap');
              onView(again ? 'whole' : v.id);
            }}
          >
            {v.label}
          </button>
        ))}
      </div>
    </div>
  );
}

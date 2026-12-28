import { ArrowLeft, Camera, Copy, type LucideIcon, Trash2 } from 'lucide-react';
import type { CSSProperties, Ref } from 'react';
import { sound } from '../../audio';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import { PhoneApart, PhoneBack, PhoneEdge, PhoneFront } from '../design/icons';
import { IconButton } from '../kit';
import { captionFor, type ProductView, views } from './captions';
import { CompanyMark } from './CompanyMark';
import { goBack } from './goBack';
import type { Units } from './spec';
import { Tool } from './Tool';

interface HeroTitleProps {
  ref: Ref<HTMLDivElement>;
  design: PhoneDesign;
  units: Units;
  view: ProductView;
}

/** The name of the phone, set like the headline of an advert, and what can be seen from here. */
export function HeroTitle({ ref, design, units, view }: HeroTitleProps) {
  const company = useGame((s) => s.company);
  const name = design.name.trim() || 'Unnamed phone';
  // The longest word decides how large it can be. The rest goes on the next line.
  const length = Math.max(6, ...name.split(/\s+/).map((word) => word.length));
  return (
    <header ref={ref} className="device-top">
      <IconButton label="Go back" icon={ArrowLeft} word="Back" onClick={goBack} />
      <div className="device-title">
        {company && (
          <p className="device-maker">
            <CompanyMark company={company} size={16} />
            <span dir="auto">{company.name}</span>
          </p>
        )}
        <h1 dir="auto" style={{ '--length': length } as CSSProperties}>
          {name}
        </h1>
        {design.tagline && <p className="device-tagline">{design.tagline}</p>}
        <p className="device-caption" role="status">
          <span key={view}>{captionFor(view, design, units)}</span>
        </p>
      </div>
    </header>
  );
}

const ICONS: Record<ProductView, LucideIcon> = {
  whole: PhoneFront,
  back: PhoneBack,
  profile: PhoneEdge,
  camera: Camera,
  inside: PhoneApart,
};

interface HeroToolsProps {
  ref: Ref<HTMLDivElement>;
  view: ProductView;
  onView(view: ProductView): void;
  onCopy(): void;
  /** Left out where it cannot be scrapped. */
  onScrap?: (() => void) | undefined;
}

/** What can be done with the whole phone, and the places to stand. As in the lab, words under every picture. */
export function HeroTools({ ref, view, onView, onCopy, onScrap }: HeroToolsProps) {
  const look = (id: ProductView) => {
    const again = id === view && id === 'inside';
    sound(id === 'inside' && !again ? 'open' : 'tap');
    onView(again ? 'whole' : id);
  };
  return (
    <div ref={ref} className="device-tools" data-clear>
      <div>
        <Tool icon={Copy} label="Copy" onClick={onCopy} />
        {onScrap && <Tool icon={Trash2} label="Scrap" onClick={onScrap} />}
      </div>
      <div role="group" aria-label="View">
        {views.map(({ id, label }) => (
          <Tool
            key={id}
            icon={ICONS[id]}
            label={label}
            pressed={id === view}
            onClick={() => look(id)}
          />
        ))}
      </div>
    </div>
  );
}

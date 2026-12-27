import { Ban, Check } from 'lucide-react';
import { createContext, memo, type ReactNode, useContext } from 'react';
import { money, signed } from './format';
import { usePeek } from './peek';
import { cx, Icon, sameProps } from './shared';

/**
 * Cost of the choice in use, so every card can show its difference. It arrives
 * by context: a new choice then redraws the prices and not the pictures.
 */
export const CostInUse = createContext<number | null>(null);

/** One thing a choice gives or takes: "+1.4 h". */
export interface Effect {
  text: string;
  good: boolean;
}

export type CardVariant = 'tall' | 'wide' | 'compact';
export interface OptionCardProps {
  id: string;
  name: string;
  picture?: ReactNode;
  /** Let the picture run to the edges, for papers, materials and wallpapers. */
  fill?: boolean;
  /** The one number that matters most, such as "50 MP". */
  figure?: string;
  /** One plain sentence. Compact cards only read it out. */
  blurb?: string;
  /** Dollars each. Shown as a difference inside an OptionGrid. */
  cost?: number;
  /** What choosing it would give and take, beside the money. */
  effects?: readonly Effect[];
  selected?: boolean;
  /** Why it does not fit this design, such as "Needs an OLED screen". */
  disabled?: string;
  variant?: CardVariant;
  /** Several cards may be on at once. */
  several?: boolean;
  tabIndex?: number;
  onPick(id: string): void;
}

export const OptionCard = memo(function OptionCard(p: OptionCardProps) {
  const { variant = 'tall', disabled: reason } = p;
  const pick = () => !reason && p.onPick(p.id);
  const { skipClick, ...peek } = usePeek(pick, p.id);
  return (
    <button
      type="button"
      data-item
      className={cx('k-card', `k-card-${variant}`)}
      role={p.several ? 'checkbox' : 'radio'}
      aria-checked={!!p.selected}
      aria-disabled={reason ? true : undefined}
      tabIndex={p.tabIndex}
      {...peek}
      onClick={() => !skipClick?.() && pick()}
    >
      {p.picture && (
        <span className="k-card-pic" data-fill={p.fill || undefined} aria-hidden>
          {p.picture}
        </span>
      )}
      <span className="k-card-text">
        <span className="k-card-name">{p.name}</span>
        {p.figure && <span className="k-card-figure figure">{p.figure}</span>}
        {!reason && p.cost !== undefined && <Cost cost={p.cost} selected={p.selected} />}
        {!reason &&
          !p.selected &&
          p.effects?.map(({ text, good }) => (
            <span key={text} className="k-card-effect figure" data-tone={good ? 'good' : 'bad'}>
              {text}
            </span>
          ))}
        {reason && (
          <span className="k-card-reason">
            <Icon of={Ban} size={14} />
            <span>{reason}</span>
          </span>
        )}
        {p.blurb && (
          <span className={variant === 'compact' ? 'visually-hidden' : 'k-card-blurb'}>
            {p.blurb}
          </span>
        )}
      </span>
      <span className="k-card-badge" aria-hidden>
        <Icon of={Check} size={16} />
      </span>
    </button>
  );
}, sameProps);

/** The chosen card shows its price, the others what changing to them would do. */
function Cost({ cost, selected }: Pick<OptionCardProps, 'selected'> & { cost: number }) {
  const inUse = useContext(CostInUse);
  const text =
    inUse === null || selected
      ? money(cost)
      : cost === inUse
        ? 'Same cost'
        : signed(cost - inUse, money);
  return <span className="k-card-cost figure">{text}</span>;
}

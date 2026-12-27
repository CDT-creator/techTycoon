import { Ban, Check } from 'lucide-react';
import { createContext, memo, type ReactNode, useContext } from 'react';
import { money, signed } from './format';
import { usePeek } from './peek';
import { cx, Icon, sameProps } from './shared';

/** Dollars that each choice would add to the cost or take from it, by its id. */
export type Differences = ReadonlyMap<string, number>;
/**
 * They arrive by context: a new choice then redraws the prices and not the pictures.
 * One that is still being worked out is missing. Null where cards stand by themselves.
 */
export const DifferencesContext = createContext<Differences | null>(null);

/** One thing a choice gives or takes: "+1.4 h". */
export interface Effect {
  text: string;
  good: boolean;
}

/** A name with a word of so many letters may be wider than a small card. */
const LONG = /[^\s-]{11}/;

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
  /** Dollars each. A card that is not in use shows its difference inside an OptionGrid. */
  cost?: number;
  /** Has a line for its price. Usually it has one when it has a cost. */
  priced?: boolean;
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
  const { variant = 'tall', disabled: reason, priced = p.cost !== undefined } = p;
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
        <span className="k-card-name" data-long={LONG.test(p.name) || undefined}>
          {p.name}
        </span>
        {p.figure && <span className="k-card-figure figure">{p.figure}</span>}
        {!reason && priced && <Cost id={p.id} cost={p.cost} selected={p.selected} />}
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

/** Less than this is no difference, and would be written as $0.00. */
export const CENT = 0.005;

/** The chosen card shows its price, the others what changing to them would do. */
function Cost({ id, cost, selected }: Pick<OptionCardProps, 'id' | 'cost' | 'selected'>) {
  const differences = useContext(DifferencesContext);
  // Until the answer comes its line is kept free, so that nothing moves.
  let text = '\u00a0';
  if (selected || !differences) {
    if (cost === undefined) return null;
    text = money(cost);
  } else {
    const by = differences.get(id);
    if (by !== undefined) text = Math.abs(by) < CENT ? 'Same cost' : signed(by, money);
  }
  return <span className="k-card-cost figure">{text}</span>;
}

import { Check } from 'lucide-react';
import { sound } from '../../../audio';
import { type Buyer, buyers, marketOf } from '../../../design/buyers';
import type { BuyerId, PhoneDesign } from '../../../design/types';
import { Dialog, Icon } from '../../kit';
import { groupKeys } from '../../kit/shared';
import './aim.css';
import { Face } from './Face';
import { bestFor, crowd, dollars, fitFor, fitWords, MOST_FIT, weighsMost } from './people';
import { Said } from './Tastes';

interface AimDialogProps {
  design: PhoneDesign;
  onPick(id: BuyerId): void;
  onClose(): void;
}

/** The five groups of buyers side by side, and how this phone suits each of them today. */
export function AimDialog({ design, onPick, onClose }: AimDialogProps) {
  const best = bestFor(design);
  return (
    <Dialog open title={`Who is ${design.name} for?`} onClose={onClose}>
      <div
        className="aim-cards"
        role="radiogroup"
        aria-label="Groups of buyers"
        onKeyDown={(e) => groupKeys(e, false)}
      >
        {buyers.map((b) => (
          <Card
            key={b.id}
            buyer={b}
            design={design}
            on={b.id === design.aim}
            best={b.id === best}
            onPick={() => {
              sound('pick');
              onPick(b.id);
            }}
          />
        ))}
      </div>
      <p className="aim-foot">
        Prices and numbers are for {design.year}. Their wishes are marked on every dial, and you
        settle on a group when you set the price.
      </p>
    </Dialog>
  );
}

interface CardProps {
  buyer: Buyer;
  design: PhoneDesign;
  on: boolean;
  /** Nobody likes this phone more. */
  best: boolean;
  onPick(): void;
}

function Card({ buyer, design, on, best, onPick }: CardProps) {
  const { id, name, face, wish } = buyer;
  const { people, share, price } = marketOf(id, design.year);
  const { value: fit, tastes } = fitFor(design, id);
  const [first] = tastes;
  return (
    <button
      type="button"
      role="radio"
      data-item
      className="aim-card"
      aria-checked={on}
      tabIndex={on ? 0 : -1}
      onClick={onPick}
    >
      <span className="aim-photo">
        <Face id={id} />
        <span className="aim-fit">
          <b className="figure">{fit.toFixed(1)}</b>
          <small data-best={best || undefined}>
            {best ? 'best of five' : `fit out of ${MOST_FIT}`}
          </small>
        </span>
        {on && (
          <i>
            <Icon of={Check} size={15} />
          </i>
        )}
      </span>
      <b className="aim-name">{name}</b>
      <span className="aim-wish">
        <q>{wish}</q>
        <small>{face}</small>
      </span>
      <span className="aim-fact">
        <span className="aim-bar">
          <i style={{ width: `${(fit / MOST_FIT) * 100}%` }} />
        </span>
        <span className="aim-words">{fitWords(fit)}</span>
      </span>
      <span className="aim-fact aim-weighs">
        <small>Weigh most</small>
        {weighsMost(buyer)}
      </span>
      <span className="aim-taste">
        {first ? <Said taste={first} /> : 'Nothing about it beyond the scores moves them.'}
      </span>
      <span className="aim-line">
        <small>Pay</small>
        <span className="figure">{price.map(dollars).join(' to ')}</span>
      </span>
      <span className="aim-line">
        <small>{Math.round(share * 100)}% of all</small>
        <span className="figure">{crowd(people)}</span>
      </span>
    </button>
  );
}

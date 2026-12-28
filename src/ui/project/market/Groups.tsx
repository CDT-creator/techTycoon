import type { CSSProperties } from 'react';
import type { GroupCard } from '../../../business';
import type { BuyerId } from '../../../design/types';
import { buyerBy } from '../../../design/buyers';
import { sound } from '../../../audio';
import { measure, usePeek } from '../../kit';
import { Face } from '../../lab/sheet/Face';
import { crowd as people, MOST_FIT } from '../../lab/sheet/people';
import { Answers } from '../Answers';
import type { Choice } from '../useChoice';
import { marks } from './say';

interface GroupsProps {
  cards: readonly GroupCard[];
  choice: Choice<BuyerId>;
}

/** The five groups side by side. Resting on one shows what the phone would come to with them. */
export function Groups({ cards, choice }: GroupsProps) {
  const best = Math.max(...cards.map((c) => c.fair.fit));
  return (
    <div className="market-groups">
      <p aria-hidden>
        <span>fair price</span>
        <span>Fit of {MOST_FIT}</span>
        <span>buyers</span>
      </p>
      <Answers choice={choice} label="Groups of buyers">
        {cards.map((card) => (
          <Group key={card.id} card={card} choice={choice} best={card.fair.fit === best} />
        ))}
      </Answers>
    </div>
  );
}

function Group({
  card,
  choice,
  best,
}: {
  card: GroupCard;
  choice: Choice<BuyerId>;
  best: boolean;
}) {
  const { id, fair } = card;
  const { name, wish } = buyerBy(id);
  const pick = () => {
    sound('pick');
    choice.pick(id);
  };
  const { skipClick, ...rest } = usePeek(pick, id);
  const on = choice.picked === id;
  return (
    <button
      type="button"
      role="radio"
      data-item
      className="market-group"
      aria-checked={on}
      data-shown={choice.shown === id || undefined}
      tabIndex={on ? 0 : -1}
      {...rest}
      onClick={() => !skipClick?.() && pick()}
    >
      <Face id={id} />
      <b>{name}</b>
      <small>{wish}</small>
      <span className="market-price figure">
        ${measure(fair.price)}
        <span className="visually-hidden"> is a fair price</span>
      </span>
      <span className="figure" data-best={best || undefined}>
        {marks(fair.fit)}
        <span className="visually-hidden"> of {MOST_FIT} for Fit</span>
        <i style={{ '--fit': fair.fit / MOST_FIT } as CSSProperties} />
      </span>
      <span className="figure">
        {people(card.people)}
        <span className="visually-hidden"> of them buy a phone</span>
      </span>
    </button>
  );
}

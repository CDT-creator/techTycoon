import { measure } from '../../kit';

/** The ticket on a string that hangs from the phone in the shop. */
export function Tag({ price, name }: { price: number; name: string }) {
  return (
    <div className="market-tag" aria-hidden>
      <svg viewBox="0 0 34 104">
        <path d="M2 2C6 40 20 70 30 104" />
      </svg>
      <span>
        <small>{name}</small>
        <b className="figure">${measure(price)}</b>
      </span>
    </div>
  );
}

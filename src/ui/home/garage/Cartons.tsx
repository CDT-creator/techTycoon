import type { CSSProperties } from 'react';
import { objects } from '../../lab/objects';
import { type Pile, pileOf } from './cartonPile';
import type { Places } from './place';

interface CartonsProps {
  units: number;
  place: Places['trolley'];
}

/** The phones that were ordered, by the door: a carton for every thousand. */
export function Cartons({ units, place }: CartonsProps) {
  const pile = pileOf(units);
  const { size, left, foot } = place;
  return (
    <div
      className="garage-cartons"
      style={{ left, top: foot, '--carton': `${size}px` } as CSSProperties}
      role="img"
      aria-label={`${units.toLocaleString('en-GB')} phones in cartons`}
    >
      {pile.rows.map((many, row) =>
        Array.from({ length: many }, (_, i) => (
          <img key={`${row} ${i}`} src={objects.carton} alt="" style={spot(pile, row, i, many)} />
        )),
      )}
      <span className="garage-tag" data-small>
        <b className="figure">{units.toLocaleString('en-GB')}</b>
        <span>{pile.each === 1000 ? 'phones' : `phones, ${pile.each / 1000}k a carton`}</span>
      </span>
    </div>
  );
}

/** Each row stands on the one below it, a little further in, and the later ones stand in front. */
function spot({ wide }: Pile, row: number, i: number, many: number): CSSProperties {
  const across = i * 0.78 + ((wide - many) * 0.78) / 2;
  return {
    left: `calc(var(--carton) * ${across.toFixed(3)})`,
    bottom: `calc(var(--carton) * ${(row * 0.62).toFixed(3)})`,
    animationDelay: `${(row * wide + i) * 45}ms`,
  };
}

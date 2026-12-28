import type { Piece, Place, Product } from '../../business';
import { Cutting } from './Cutting';
import './cuttings.css';
import { useCure, usePieces } from './usePieces';

export interface ReviewsProps {
  product: Product;
  /**
   * Leads to where a cause could be put right: a page of the lab, the price, the box. Without it the
   * causes are only read.
   */
  onPlace?(place: Place, piece: Piece): void;
}

/** The four reviews of a phone as they were printed, to be read again whenever the player likes. */
export function Reviews({ product, onPlace }: ReviewsProps) {
  const pieces = usePieces(product.design);
  const cure = useCure(product);
  return (
    <ul className="cuttings" aria-label="Reviews">
      {pieces.map((piece) => (
        <li key={piece.paper.id}>
          <Cutting
            piece={piece}
            cure={piece.paper.part === 'fit' ? cure : null}
            onPlace={onPlace}
          />
        </li>
      ))}
    </ul>
  );
}

import { useMemo } from 'react';
import { type Cure, type Piece, piecesFor, type Product, reviewOf } from '../../business';
import { useGame } from '../../state/store';

/** What the four papers wrote about a phone that has come out. */
export function usePieces(id: string): Piece[] {
  const business = useGame((s) => s.business);
  const designs = useGame((s) => s.designs);
  const maker = useGame((s) => s.company?.name ?? '');
  return useMemo(
    () => (business ? piecesFor(business, designs, id, maker) : []),
    [business, designs, id, maker],
  );
}

/** The change that would have helped the phone most, with everything it brings along. */
export function useCure(product: Product): Cure | null {
  const design = useGame((s) => s.designs.find((d) => d.id === product.design));
  return useMemo(
    () => (design ? reviewOf(product, design).weakest.cure : null),
    // It follows from what was launched, which never changes. The weeks of the sale do.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [design, product.design],
  );
}

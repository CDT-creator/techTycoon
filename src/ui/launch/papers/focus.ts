import { bugsIn, type Piece, type Product } from '../../../business';
import type { StationId } from '../../../design/stations';
import type { PhoneDesign } from '../../../design/types';
import type { Focus } from '../../../three/phone/model';
import { pagesOf } from '../../lab/stations';

/** What a page of the lab looks at, on this very phone. */
const lookOf = (design: PhoneDesign, bench: StationId, page?: string): Focus => {
  // The bench of the battery shows the whole inside. Here it is only the battery that matters.
  if (page === 'battery') return 'battery';
  const pages = pagesOf(bench, design);
  return (pages.find((p) => p.id === page) ?? pages[0])?.focus ?? 'whole';
};

/** The part of the phone that a review speaks of: where its cause lies, or its worst fault. */
export function focusFor({ paper, cause }: Piece, product: Product, design: PhoneDesign): Focus {
  const { place } = cause;
  if (place?.at === 'lab') return lookOf(design, place.bench, place.page);
  const [worst] = paper.id === 'bench' ? bugsIn(product.bugs, design) : [];
  if (worst) return lookOf(design, worst.bench, worst.page);
  return paper.id === 'lid' ? 'back' : 'whole';
}

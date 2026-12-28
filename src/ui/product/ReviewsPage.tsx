import { Reviews } from '../launch';
import { doBetter } from './next';
import type { PageProps } from './page';
import { Panel } from './Panel';

/** What the papers wrote on launch day, each with the way to a better phone next time. */
export function ReviewsPage({ product }: PageProps) {
  return (
    <Panel title="What they wrote" lead="“Do it better” opens a copy. This one is sold.">
      <Reviews product={product} onPlace={(place) => doBetter(product.design, place)} />
    </Panel>
  );
}

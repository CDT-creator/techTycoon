import type { Cents } from '../../../business';
import { objects } from '../../lab/objects';
import { dollars } from '../costs';

/** What has just been paid at the factory, and what it was for. */
export function Bill({ paid }: { paid: Cents }) {
  return (
    <section className="bill" aria-label="Paid today">
      <h3>
        Tooling and certification
        <b className="figure">{dollars(paid)}</b>
      </h3>
      <p>
        <img src={objects.factory} alt="" />
        Steel moulds, cut for this body and no other.
      </p>
      <p>
        <img src={objects.sheet} alt="" />
        Papers for the network, the socket and the plane.
      </p>
    </section>
  );
}

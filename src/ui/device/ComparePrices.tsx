import { type CSSProperties, useMemo } from 'react';
import { fairFor, type Job, neighboursFor, outlookOf, priceNow, shopsOn } from '../../business';
import { measure, SectionHeading } from '../kit';
import { called } from '../lab/sheet/people';
import type { Phone } from './phones';

/** A phone on the shelf, as the buyers of the phone on the bench see it. */
interface Priced {
  id: string;
  name: string;
  price: number;
  fit: number;
  /** What they would find fair for it. */
  fair: number;
}

/** The phones of a comparison that have a price today: the one on the bench, and rivals on sale. */
export function pricedOn(job: Job, phones: readonly Phone[]): Priced[] {
  const { business, design } = job;
  const outlook = outlookOf(job);
  const rivals = neighboursFor(design.aim, shopsOn(design.year, business));
  return phones.flatMap(({ id, name }): Priced[] => {
    if (id === design.id) {
      const { fit, price: fair } = fairFor(design, design.aim);
      return [{ id, name, price: priceNow(job, outlook), fit, fair }];
    }
    const rival = rivals.find((r) => r.design.id === id);
    return rival ? [{ id, name, price: rival.price, fit: rival.fit, fair: rival.fair }] : [];
  });
}

const dollars = (n: number) => `$${measure(n)}`;

/**
 * What the phones ask and what they do for the money, seen by the buyers that the one on the bench is for.
 * Only while its price is being decided, which is when somebody comes here from the shelf.
 */
export function ComparePrices({ job, phones }: { job: Job; phones: Phone[] }) {
  const priced = useMemo(() => pricedOn(job, phones), [job, phones]);
  if (priced.length < 2 || !priced.some((p) => p.id === job.design.id)) return null;
  const prices = priced.map((p) => p.price);
  const most = Math.max(...priced.map((p) => p.fit));
  return (
    <section className="compare-section">
      <SectionHeading
        title="On the shelf"
        hint={`As ${called(job.design.aim)} see them. ${priced
          .map((p) => `${p.name} is worth ${dollars(p.fair)} to them.`)
          .join(' ')}`}
      />
      <div className="compare-rounds">
        <Round
          title="Price"
          rows={priced.map((p) => ({
            ...p,
            shown: dollars(p.price),
            share: p.price / Math.max(...prices),
            wins: p.price === Math.min(...prices),
          }))}
        />
        <Round
          title="Fit"
          rows={priced.map((p) => ({
            ...p,
            shown: `${p.fit.toFixed(1)} of 4`,
            share: p.fit / 4,
            wins: p.fit === most,
          }))}
        />
      </div>
    </section>
  );
}

interface RoundProps {
  title: string;
  rows: { id: string; name: string; shown: string; share: number; wins: boolean }[];
}

/** One figure for all of them, drawn like the rounds under it. */
function Round({ title, rows }: RoundProps) {
  return (
    <div className="compare-round">
      <h3>{title}</h3>
      <dl>
        {rows.map(({ id, name, shown, share, wins }) => (
          <div key={id} data-wins={wins || undefined}>
            <dt>{name}</dt>
            <dd className="figure">{shown}</dd>
            <i style={{ '--at': share } as CSSProperties} />
          </div>
        ))}
      </dl>
    </div>
  );
}

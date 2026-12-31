import type { Business, Standing } from '../../../business';
import type { Company, PhoneDesign } from '../../../design/types';
import { Dialog, SectionHeading } from '../../kit';
import { Photo, standing } from '../Photo';
import './allPhones.css';
import { shownAs } from './words';

interface AllPhonesProps {
  designs: PhoneDesign[];
  company: Company | null;
  business: Business;
  onTake(design: PhoneDesign): void;
  onClose(): void;
}

const SHELVES: [title: string, standings: Standing[]][] = [
  ['In the shops', ['selling']],
  ['On the bench', ['developing']],
  ['Still being designed', ['draft']],
  ['Signed off', ['signed', 'older', 'ready']],
  ['Concepts', ['concept']],
  ['Sold', ['sold']],
];

/** Every phone of the company at once, for when the shelf is too short: the last one worked on first. */
export function AllPhones({ designs, company, business, onTake, onClose }: AllPhonesProps) {
  const recent = designs.toSorted((a, b) => b.updatedAt - a.updatedAt);
  const shelf = (title: string, phones: PhoneDesign[]) =>
    phones.length > 0 && (
      <section key={title}>
        <SectionHeading small title={`${title}, ${phones.length}`} />
        <ul className="garage-all-grid">
          {phones.map((design) => (
            <li key={design.id}>
              <button type="button" onClick={() => onTake(design)}>
                <Photo design={design} company={company} {...standing(design)} />
                <b dir="auto">{design.name}</b>
                <small className="figure">{design.year}</small>
              </button>
            </li>
          ))}
        </ul>
      </section>
    );
  return (
    <Dialog open title="All your phones" onClose={onClose}>
      <div className="garage-all">
        {SHELVES.map(([title, standings]) =>
          shelf(
            title,
            recent.filter((d) => standings.includes(shownAs(d, business))),
          ),
        )}
      </div>
    </Dialog>
  );
}

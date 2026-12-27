import type { Company, PhoneDesign } from '../../../design/types';
import { Dialog, SectionHeading } from '../../kit';
import { Photo, standing } from '../Photo';

interface AllPhonesProps {
  designs: PhoneDesign[];
  company: Company | null;
  onTake(design: PhoneDesign): void;
  onClose(): void;
}

/** Every phone of the company at once, for when the shelf is too short: the last one worked on first. */
export function AllPhones({ designs, company, onTake, onClose }: AllPhonesProps) {
  const recent = designs.toSorted((a, b) => b.updatedAt - a.updatedAt);
  const shelf = (title: string, phones: PhoneDesign[]) =>
    phones.length > 0 && (
      <section>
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
        {shelf(
          'Still being designed',
          recent.filter((d) => d.stage === 'draft'),
        )}
        {shelf(
          'Signed off',
          recent.filter((d) => d.stage === 'locked'),
        )}
      </div>
    </Dialog>
  );
}

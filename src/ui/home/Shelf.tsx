import { Plus } from 'lucide-react';
import { type ReactNode, useRef } from 'react';
import type { Company, PhoneDesign } from '../../design/types';
import { Icon } from '../kit';
import { useEdges } from '../kit/shared';
import { Outline, Photo, SHELF_PHOTO, standing } from './Photo';

interface ShelfProps {
  label: string;
  designs: PhoneDesign[];
  company: Company | null;
  onOpen(design: PhoneDesign): void;
  /** Stands in the first space. */
  first?: ReactNode;
}

/**
 * Phones standing on a shelf, all to the same scale, with their names under
 * the edge. Scrolls sideways on a phone and becomes several shelves where there
 * is room.
 */
export function Shelf({ label, designs, company, onOpen, first }: ShelfProps) {
  const row = useRef<HTMLUListElement>(null);
  useEdges(row);
  return (
    <ul ref={row} className="home-shelf k-scroller" aria-label={label}>
      {first && <li>{first}</li>}
      {designs.map((d) => (
        <li key={d.id}>
          <button type="button" className="home-slot" onClick={() => onOpen(d)}>
            <span className="home-standing">
              <i className="home-shade" style={{ width: `${d.body.width * 0.92}%` }} />
              <Outline design={d} />
              <Photo design={d} company={company} view={standing(d)} {...SHELF_PHOTO} />
            </span>
            <Ticket name={d.name} year={d.year} />
          </button>
        </li>
      ))}
      {designs.length === 0 && <li className="home-bare">Phones you make will stand here.</li>}
    </ul>
  );
}

function Ticket({ name, year }: { name: string; year?: number }) {
  return (
    <span className="home-ticket">
      <b>{name}</b>
      {year !== undefined && <span className="figure">{year}</span>}
    </span>
  );
}

/** The gap on the shelf where the next phone will go. */
export function NewSlot({ onClick }: { onClick(): void }) {
  return (
    <button type="button" className="home-slot" onClick={onClick}>
      <span className="home-standing">
        <span className="home-gap">
          <Icon of={Plus} size={28} />
        </span>
      </span>
      <Ticket name="New phone" />
    </button>
  );
}

import { type CSSProperties, useRef } from 'react';
import type { Company, PhoneDesign } from '../../../design/types';
import { useEdges } from '../../kit/shared';
import { Outline, Photo, SHELF_PHOTO, standing } from '../Photo';
import type { Places } from './place';
import { Tag } from './Tag';

interface ShelfProps {
  designs: PhoneDesign[];
  company: Company | null;
  place: Places['shelf'];
  /** Puts a phone on the bench. */
  onTake(design: PhoneDesign): void;
}

/**
 * The other phones, standing on the shelf in the picture, all to one scale. With
 * many of them the shelf scrolls sideways, behind the one on the bench.
 */
export function Shelf({ designs, company, place, onTake }: ShelfProps) {
  const row = useRef<HTMLUListElement>(null);
  useEdges(row);
  const style = {
    left: place.left,
    width: place.width,
    '--board': `${place.y}px`,
    // The tallest phone stops short of the shelf over it.
    '--stand': `${place.room * 0.9}px`,
  } as CSSProperties;
  return (
    <ul ref={row} className="garage-shelf k-scroller" aria-label="Your other phones" style={style}>
      {designs.map((design) => (
        <li key={design.id}>
          <button type="button" onClick={() => onTake(design)}>
            <span className="visually-hidden">Put on the bench: </span>
            <span className="garage-standing">
              <i style={{ width: `${design.body.width * 0.8}%` }} />
              <Outline design={design} />
              <Photo design={design} company={company} view={standing(design)} {...SHELF_PHOTO} />
            </span>
            <Tag design={design} small />
          </button>
        </li>
      ))}
    </ul>
  );
}

import { type CSSProperties, useRef, useState } from 'react';
import { sound } from '../../../audio';
import type { Company, PhoneDesign } from '../../../design/types';
import { useEdges } from '../../kit/shared';
import { Photo, standing } from '../Photo';
import { AllPhones } from './AllPhones';
import type { Places } from './place';
import { Tag } from './Tag';

interface ShelfProps {
  /** Every phone there is, also the one on the bench. */
  designs: PhoneDesign[];
  onBench: PhoneDesign | undefined;
  company: Company | null;
  place: Places['shelf'];
  /** Puts a phone on the bench. */
  onTake(design: PhoneDesign): void;
}

/** More than this and nobody finds one by sliding along the shelf. */
const MANY = 8;
/** The board that the tag for all of them takes. */
const TAG = 62;

/**
 * The other phones, the newest first, standing on the shelf in the picture, all to one
 * scale. It scrolls sideways. A company with many of them keeps the rest behind a tag.
 */
export function Shelf({ designs, onBench, company, place, onTake }: ShelfProps) {
  const row = useRef<HTMLUListElement>(null);
  useEdges(row);
  const [all, setAll] = useState(false);
  const many = designs.length > MANY;
  const others = designs
    .filter((d) => d !== onBench)
    .toSorted((a, b) => b.createdAt - a.createdAt)
    .slice(0, many ? MANY : undefined);
  const style = {
    left: place.left,
    width: place.width - (many ? TAG : 0),
    '--board': `${place.y}px`,
    // The tallest phone stops short of the shelf over it.
    '--stand': `${place.room * 0.9}px`,
  } as CSSProperties;
  return (
    <>
      <ul
        ref={row}
        className="garage-shelf k-scroller"
        aria-label="Your other phones"
        style={style}
      >
        {others.map((design) => (
          <li key={design.id}>
            <button type="button" onClick={() => onTake(design)}>
              <span className="visually-hidden">Put on the bench: </span>
              <span className="garage-standing">
                <i style={{ width: `${design.body.width * 0.8}%` }} />
                <Photo design={design} company={company} {...standing(design)} />
              </span>
              <Tag design={design} small />
            </button>
          </li>
        ))}
      </ul>
      {many && (
        <button
          type="button"
          className="garage-more"
          style={{ left: place.left + place.width - TAG, top: place.y, width: TAG }}
          aria-haspopup="dialog"
          onClick={() => {
            sound('open');
            setAll(true);
          }}
        >
          <span className="garage-tag" data-small>
            <b>All {designs.length}</b>
            <span>phones</span>
          </span>
        </button>
      )}
      {all && (
        <AllPhones
          designs={designs}
          company={company}
          onTake={(design) => {
            setAll(false);
            onTake(design);
          }}
          onClose={() => setAll(false)}
        />
      )}
    </>
  );
}

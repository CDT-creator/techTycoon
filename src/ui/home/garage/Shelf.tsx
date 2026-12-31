import { type CSSProperties, useRef, useState } from 'react';
import { sound } from '../../../audio';
import { type Business, type Standing, standingOf } from '../../../business';
import type { Company, PhoneDesign } from '../../../design/types';
import { useEdges } from '../../kit/shared';
import { Photo, standing } from '../Photo';
import { AllPhones } from './AllPhones';
import { isLit } from './goingOn';
import type { Places } from './place';
import { Tag } from './Tag';

interface ShelfProps {
  /** Every phone there is, also the one on the bench. */
  designs: PhoneDesign[];
  onBench: PhoneDesign | undefined;
  company: Company | null;
  business: Business;
  place: Places['shelf'];
  /** Puts a phone on the bench. */
  onTake(design: PhoneDesign): void;
}

/** What stands nearest to the bench: what earns money, then what can still become something. */
const ORDER: Standing[] = [
  'developing',
  'selling',
  'ready',
  'draft',
  'signed',
  'concept',
  'older',
  'sold',
];
const rank = (d: PhoneDesign, business: Business) => ORDER.indexOf(standingOf(d, business));

/** More than this and nobody finds one by sliding along the shelf. */
const MANY = 8;
/** The board that the tag for all of them takes. */
const TAG = 62;

/**
 * The other phones, standing on the shelf in the picture, all to one scale. It scrolls sideways. Those that
 * cannot be built yet are only a pale idea, until the day they can. A company with many phones keeps the rest
 * behind a tag.
 */
export function Shelf({ designs, onBench, company, business, place, onTake }: ShelfProps) {
  const row = useRef<HTMLUListElement>(null);
  useEdges(row);
  const [all, setAll] = useState(false);
  const many = designs.length > MANY;
  const others = designs
    .filter((d) => d !== onBench)
    .toSorted((a, b) => rank(a, business) - rank(b, business) || b.createdAt - a.createdAt)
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
          <li
            key={design.id}
            data-standing={standingOf(design, business)}
            data-lit={isLit(design, business) || undefined}
          >
            <button type="button" onClick={() => onTake(design)}>
              <span className="visually-hidden">Put on the bench: </span>
              <span className="garage-standing">
                <i style={{ width: `${design.body.width * 0.8}%` }} />
                <Photo design={design} company={company} {...standing(design)} />
              </span>
              <Tag design={design} business={business} small />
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
          business={business}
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

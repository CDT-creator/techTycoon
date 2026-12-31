import { type CSSProperties, useState } from 'react';
import { sound } from '../../../audio';
import type { Business, Standing } from '../../../business';
import type { Company, PhoneDesign } from '../../../design/types';
import { Photo, standing } from '../Photo';
import { AllPhones } from './AllPhones';
import { isLit } from './goingOn';
import type { Places } from './place';
import { Tag } from './Tag';
import { shownAs } from './words';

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
const rank = (d: PhoneDesign, business: Business) => ORDER.indexOf(shownAs(d, business));

/** The board that the tag for all of them takes. */
const TAG = 62;

/**
 * The other phones, standing on the shelf in the picture, all to one scale. Those that cannot be built yet are
 * only a pale idea, until the day they can. When there is no room for every one of them, a tag at the end
 * leads to all, and none is ever cut in half.
 */
export function Shelf({ designs, onBench, company, business, place, onTake }: ShelfProps) {
  const [all, setAll] = useState(false);
  // The tallest phone stops short of the shelf over it.
  const stand = place.room * 0.9;
  const each = Math.max(77, stand * 0.9);
  const room = (width: number) => Math.max(1, Math.floor(width / each));
  const many = designs.filter((d) => d !== onBench).length > room(place.width);
  const others = designs
    .filter((d) => d !== onBench)
    .toSorted((a, b) => rank(a, business) - rank(b, business) || b.createdAt - a.createdAt)
    .slice(0, many ? room(place.width - TAG) : undefined);
  const style = {
    left: place.left,
    width: place.width - (many ? TAG : 0),
    '--board': `${place.y}px`,
    '--stand': `${stand}px`,
    '--each': `${each}px`,
  } as CSSProperties;
  return (
    <>
      <ul className="garage-shelf" aria-label="Your other phones" style={style}>
        {others.map((design) => (
          <li
            key={design.id}
            data-standing={shownAs(design, business)}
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
          style={{ left: place.left + others.length * each, top: place.y, width: TAG }}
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

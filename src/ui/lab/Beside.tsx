import type { CSSProperties } from 'react';
import type { PhoneDesign } from '../../design/types';
import { FrontPicture } from '../design/pictures/parts';
import { cx } from '../kit';
import './beside.css';
import { rivalsFor } from './besides';

interface BesideProps {
  design: PhoneDesign;
  /** What is held up against each other: "Hours of use". */
  title: string;
  /** The figure under each phone, as it is written. */
  tell(d: PhoneDesign): string;
  /** Low where it only closes a page. */
  small?: boolean;
}

/** This phone between the two that its buyers would take instead, all drawn to one scale. */
export function Beside({ design, title, tell, small }: BesideProps) {
  const others = rivalsFor(design);
  const phones = [design, ...others.map((r) => r.design)];
  const tallest = Math.max(...phones.map((d) => d.body.height));
  return (
    <figure className="beside" data-small={small || undefined} aria-label={title}>
      <figcaption>{title}</figcaption>
      <ul>
        {phones.map((d, i) => (
          <li key={d.id} className={cx(!i && 'beside-ours')}>
            <span style={{ '--tall': d.body.height / tallest } as CSSProperties} aria-hidden>
              <FrontPicture
                body={d.body}
                display={d.display}
                front={d.front}
                frame={d.frame.colour}
                crop="whole"
              />
            </span>
            <span>
              <b className="figure">{tell(d)}</b>
              <small>
                {i > 0 && <i>{others[i - 1]!.company.name} </i>}
                {d.name}
              </small>
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

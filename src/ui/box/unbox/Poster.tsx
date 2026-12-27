import { overlay } from '../../../app/overlay';
import { createPortal } from 'react-dom';
import type { Company, PhoneDesign } from '../../../design/types';
import { Mark } from '../Mark';
import type { PosterType } from './posterType';

/** The name, as large as it goes, on the backdrop behind the phone. */
export function PosterName({ type }: { type: PosterType }) {
  const { lines, size, top } = type;
  return createPortal(
    <p className="unbox-name" style={{ fontSize: size, top }} aria-hidden>
      {lines.map((line) => (
        <span key={line}>{line}</span>
      ))}
    </p>,
    overlay(),
  );
}

/** The line about it, and who made it. */
export function PosterFoot({ design, company }: { design: PhoneDesign; company: Company | null }) {
  return (
    <div className="unbox-foot">
      <h1 className="visually-hidden">{design.name}</h1>
      <p>{design.tagline || `Made in ${design.year}.`}</p>
      <span className="unbox-maker">
        <Mark company={company} />
        {company?.name}
      </span>
    </div>
  );
}

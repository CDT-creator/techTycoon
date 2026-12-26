import type { SVGProps } from 'react';
import { catalog } from '../../design/catalog';
import type { Company } from '../../design/types';
import { monogram } from '../../three/logo';

/** The company's logo, or its initials, in the current text colour. */
export function Mark({ company, ...rest }: SVGProps<SVGSVGElement> & { company: Company | null }) {
  const logo = catalog.logos.find((l) => l.id === company?.logo);
  return (
    <svg viewBox="0 0 100 100" aria-hidden {...rest}>
      {logo ? (
        <path d={logo.path} fill="currentColor" />
      ) : (
        <text x="50" y="78" textAnchor="middle" fontSize="80" fontWeight="700" fill="currentColor">
          {monogram(company?.name ?? '')}
        </text>
      )}
    </svg>
  );
}

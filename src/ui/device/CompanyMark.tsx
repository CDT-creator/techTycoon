import { catalog } from '../../design/catalog';
import type { Company } from '../../design/types';
import { monogram } from '../../three/logo';

/** A company's logo in the colour of the text around it. Its name goes beside it. */
export function CompanyMark({ company, size = 18 }: { company: Company; size?: number }) {
  const logo = catalog.logos.find((l) => l.id === company.logo);
  return (
    <svg className="device-mark" viewBox="0 0 100 100" width={size} height={size} aria-hidden>
      {logo ? (
        <path d={logo.path} />
      ) : (
        <text x="50" y="50" textAnchor="middle" dominantBaseline="central">
          {monogram(company.name)}
        </text>
      )}
    </svg>
  );
}

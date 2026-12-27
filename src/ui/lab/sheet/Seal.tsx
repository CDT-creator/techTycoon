import { useGame } from '../../../state/store';
import { CompanyMark } from '../../device/CompanyMark';
import './seal.css';

/** The company's wax in miniature, on whatever belongs to a phone that is signed. */
export function Seal() {
  const company = useGame((s) => s.company);
  return <span className="seal">{company && <CompanyMark company={company} size={10} />}</span>;
}

import { arrivalOf, opened } from '../../../business';
import { parts } from '../../../design/shelves';

/** For tests: something new, and a company on the very day it came. */
export function dayOn(key: string) {
  const { year, on = '01-01' } = parts.get(key)!;
  const day = (Date.parse(`${year}-${on}`) - Date.parse(`${year}-01-01`)) / 86_400_000;
  return { arrival: arrivalOf(key, year)!, business: { ...opened(year, 1), day } };
}

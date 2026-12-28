export { type Expectation, expectations, habitOf, has } from '../../design/expected';

/** The plainer and the better version of the same thing. Nobody needs both. */
const TWINS: Record<string, string> = {
  cable: 'cableBraided',
  cableBraided: 'cable',
  charger: 'chargerFast',
  chargerFast: 'charger',
};

/** Puts something in or takes it out. A better cable takes the place of the plain one. */
export function toggleItem(contents: readonly string[], id: string): string[] {
  if (contents.includes(id)) return contents.filter((x) => x !== id);
  const twin = TWINS[id];
  if (!twin || !contents.includes(twin)) return [...contents, id];
  return contents.map((x) => (x === twin ? id : x));
}

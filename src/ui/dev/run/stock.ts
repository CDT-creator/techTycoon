import { addSums, type Business, type Cents, freedomOf } from '../../../business';
import { parts } from '../../../design/shelves';
import type { PhoneDesign } from '../../../design/types';
import type { World } from '../../../state/dev';

/** The company with so much cash. The difference goes on the line of the opening, so all sums still add up. */
export function withCash(business: Business, cash: Cents): Business {
  const { money } = business;
  const [first = { year: business.opened, sums: {} }, ...rest] = money.periods;
  const sums = addSums(first.sums, { opening: cash - money.cash });
  return { ...business, money: { ...money, cash, periods: [{ ...first, sums }, ...rest] } };
}

const EVERYTHING = [...parts.keys()];
const hasAll = ({ own }: PhoneDesign) => own?.length === EVERYTHING.length;

/**
 * The phones with every part there is on their shelves, or with those of their day again. One on the
 * bench or in the shops stays as it is. The same list comes back where nothing changes.
 */
export function stocked({ business, designs }: World, everything: boolean): PhoneDesign[] {
  const change = (d: PhoneDesign) => hasAll(d) !== everything && freedomOf(d, business) === 'all';
  if (!designs.some(change)) return designs;
  return designs.map((d) => {
    if (!change(d)) return d;
    const { own: _own, ...plain } = d;
    return everything ? { ...plain, own: EVERYTHING } : plain;
  });
}

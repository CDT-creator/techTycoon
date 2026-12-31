import {
  type Business,
  mayBringUp,
  mayDevelop,
  mayReorder,
  reorderPlan,
  type Showing,
  type Standing,
  type StopId,
  waitingFor,
} from '../../../business';
import type { PhoneDesign } from '../../../design/types';
import type { CopyInfo } from '../../../state/store';
import { beforeOrder } from './goBack';
import { shownAs } from './words';

/**
 * The one thing to do next. The large button of the garage, the list on the wall and the word of
 * welcome all read it here, so they can never point in different directions.
 */
export type Next =
  /** The money is gone and nothing could bring any in: back to the copy from before the order. */
  | { do: 'goBack'; copy: CopyInfo }
  /** The same without such a copy: to the list of companies, with their other copies and a new start. */
  | { do: 'companies' }
  /** Something to see. `name` is that of the phone it is about, if it is about one. */
  | { do: 'look'; showing: Showing; name: string }
  | { do: 'answer'; stop: StopId; design: PhoneDesign }
  /** Everything is under way, and only time is missing: let it pass, or watch it do so. */
  | { do: 'run' | 'watch'; design: PhoneDesign }
  | { do: 'restock' | 'carryOn' | 'develop' | 'bringUp'; design: PhoneDesign }
  | { do: 'draw'; first: boolean };

/** What stands under the lamp when nobody has put anything there: what can be worked on goes first. */
const WORTH: Record<Standing, number> = {
  developing: 5,
  draft: 4,
  signed: 4,
  older: 3,
  ready: 3,
  concept: 2,
  selling: 1,
  sold: 0,
};

/** The phone on the bench: the one the player put there, else the project, else the last one touched. */
export function onTheBench(
  designs: readonly PhoneDesign[],
  business: Business | undefined,
  chosen: string | null,
): PhoneDesign | undefined {
  const picked = designs.find((d) => d.id === chosen);
  if (picked) return picked;
  const worth = (d: PhoneDesign) => WORTH[shownAs(d, business)];
  return designs.toSorted((a, b) => worth(b) - worth(a) || b.updatedAt - a.updatedAt)[0];
}

interface Scene {
  business: Business;
  designs: readonly PhoneDesign[];
  /** The phone under the lamp. */
  bench: PhoneDesign | undefined;
  running: boolean;
  /** The copies of this company, newest first. */
  copies: readonly CopyInfo[];
}

export function nextStep({ business, designs, bench, running, copies }: Scene): Next {
  const waiting = waitingFor(business);
  const find = (id: string) => designs.find((d) => d.id === id);
  if (waiting?.for === 'money') {
    const copy = beforeOrder(copies);
    return copy ? { do: 'goBack', copy } : { do: 'companies' };
  }
  if (waiting?.for === 'eyes') {
    const { showing } = waiting;
    const name = 'design' in showing ? (find(showing.design)?.name ?? '') : '';
    return { do: 'look', showing, name };
  }
  const asked = waiting && find(waiting.design);
  if (waiting && asked) return { do: 'answer', stop: waiting.stop, design: asked };

  const job = business.project && find(business.project.design);
  const empty =
    !running && business.products.find((p) => soldOut(p, business.day) && worthMore(p, business));
  const again = empty && find(empty.design);
  if (again && (!bench || bench === again || bench === job))
    return { do: 'restock', design: again };
  const own = bench && forItself(bench, business);
  if (own) return own;
  if (job) return { do: running ? 'watch' : 'run', design: job };
  // What stands under the lamp has nowhere to go, but something else may have.
  const other = onTheBench(designs, business, null);
  return (other && forItself(other, business)) ?? { do: 'draw', first: designs.length === 0 };
}

/** What the phone under the lamp asks for, if it can go on. */
function forItself(design: PhoneDesign, business: Business): Next | null {
  switch (shownAs(design, business)) {
    case 'draft':
      return { do: 'carryOn', design };
    case 'signed':
      return mayDevelop(design, business).ok ? { do: 'develop', design } : null;
    case 'older':
    case 'ready':
      return mayBringUp(design, business) ? { do: 'bringUp', design } : null;
    case 'concept': {
      // Nobody can build it for years, so a company without a phone of today is not sent there first.
      const drawing = design.stage === 'draft' && business.products.length > 0;
      return drawing ? { do: 'carryOn', design } : null;
    }
    default:
      return null;
  }
}

/** Sold out is no reason by itself: late in its life a second order only costs money. */
function worthMore(product: Business['products'][number], business: Business) {
  const plan = reorderPlan(product, business);
  return !!plan && plan.at(plan.suits).gain > 0;
}
/** Sold out, and there is time for a second order. */
export const soldOut = (product: Business['products'][number], today: number) =>
  product.closed === null && product.tally.stock === 0 && mayReorder(product, today) === null;

import { payFor } from './money';
import { wordOf } from './outlook';
import { appealOf, priceFactor, scoreOf } from './points';
import { fairFor } from './price/fair';
import { whole, within } from './rounding';
import { newTally } from './sale/week';
import type { Business, Job, Product } from './types';
import { pointsOf, verdictOn } from './verdict';
import { wearOf } from './work/bugCount';
import { shippedFault } from './work/faults';

/** The phone leaves the bench and stands in the shops. Null while nothing was ordered. */
export function launch(job: Job): Business | null {
  const { business, project, design } = job;
  const { order } = project;
  if (!order) return null;
  const fair = fairFor(design, design.aim).price;
  const price = project.price?.dollars ?? fair;
  // The phone as it is, with every bug that is left in it, whether anybody knows of it or not.
  const bugs = [...project.bugs.open, ...project.bugs.hidden];
  const fault = shippedFault(project);
  const { rounds } = project;
  const parts = pointsOf(
    verdictOn({
      design,
      group: design.aim,
      price,
      fair,
      bugs: bugs.length,
      rounds,
      fault,
      fans: order.fans,
    }).parts,
  );
  const score = scoreOf(parts);
  const word = wordOf(business, design, design.aim);
  const product: Product = {
    design: design.id,
    year: project.year,
    launched: business.day,
    group: design.aim,
    price,
    fair,
    unitCost: order.unitCost,
    parts,
    score,
    reliability: parts.reliability,
    word,
    wear: wearOf(design),
    demand: whole(order.reach * priceFactor(price, fair) * appealOf(within(score + word, 0, 10))),
    rounds,
    bugs,
    fault,
    asked: project.asked === design.aim,
    order,
    tally: newTally(order.units),
    made: order.units,
    coming: null,
    closed: null,
    cleared: 0,
    sums: project.sums,
  };
  return {
    ...business,
    project: null,
    lastScore: score,
    products: [...business.products, product],
    showing: [...business.showing, { kind: 'launch', design: design.id }],
  };
}

/** The campaign is paid for shortly before the launch. */
export const payCampaign = (business: Business): Business =>
  payFor(business, { campaign: -(business.project?.order?.campaignCost ?? 0) });

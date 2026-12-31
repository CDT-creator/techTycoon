import { shopsOn } from './calendar';
import { payFor } from './money';
import { outlookOf, wordOf } from './outlook';
import { scoreOf } from './points';
import { fairFor } from './price/fair';
import { demandFor } from './price/temper';
import { newTally } from './sale/week';
import { boxAtLaunch, oneLaunchLess } from './trials/claims';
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
  const shop = shopsOn(project.year, business);
  const parts = pointsOf(
    verdictOn({
      design,
      shop,
      group: design.aim,
      price,
      fair,
      bugs: bugs.length,
      rounds,
      fault,
      fans: order.fans,
      mistrust: business.mistrust?.weight,
    }).parts,
  );
  const score = scoreOf(parts);
  const word = wordOf(business, design, design.aim);
  // Today is the day that the forecast looked at, so what it knew of rivals and buyers still holds.
  const { worth: willing, pace } = outlookOf(job);
  const worth = willing.at(word);
  const claims = boxAtLaunch(design, project, business.seed);
  const doubted = claims?.doubted && { kind: 'claim' as const, design: design.id };
  const product: Product = {
    design: design.id,
    ...shop,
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
    demand: demandFor(order.reach, { group: design.aim, price, fair, worth, score, word }),
    ...(worth !== fair && { worth }),
    ...(pace && { pace }),
    rounds,
    bugs,
    fault,
    asked: project.asked === design.aim,
    ...(claims && { claims }),
    ...(business.mistrust && { mistrust: business.mistrust.weight }),
    order,
    tally: newTally(order.units),
    made: order.units,
    coming: null,
    closed: null,
    cleared: 0,
    sums: project.sums,
  };
  return {
    ...oneLaunchLess(business),
    project: null,
    lastScore: score,
    products: [...business.products, product],
    showing: [
      ...business.showing,
      { kind: 'launch', design: design.id },
      ...(doubted ? [doubted] : []),
    ],
  };
}

/** The campaign is paid for shortly before the launch. */
export const payCampaign = (business: Business): Business =>
  payFor(business, { campaign: -(business.project?.order?.campaignCost ?? 0) });

/** Phones that have come out, for tests that are about what happens then and not about how they got there. */
import type { PhoneDesign } from '../../design/types';
import { drawBugs } from '../bugs';
import { shopsOn } from '../calendar';
import { scoreOf } from '../points';
import { fairFor } from '../price/fair';
import { demandFor } from '../price/temper';
import { whole } from '../rounding';
import { newTally } from '../sale/week';
import { kinds } from '../trials/claims/kinds';
import type { OnTheBox } from '../trials/types';
import type { Business, Product } from '../types';
import { pointsOf, verdictOn } from '../verdict';
import { unitCostOf } from '../price/answers';
import { factoryRisk } from '../work/faults';
import { pick } from './phones';

const DAYS = 365.25;
const REACH = 24_000;

export interface Luck {
  /** The price as a share of the fair one. */
  price: number;
  bugs: number;
  rounds: number;
  shipsFault: boolean;
  /** 0 to 1: how far into its year it comes out. */
  when: number;
  /** What the box says of a fall, as a multiple of what the phone survives. A reviewer tries it. */
  claims: number | null;
}
export function anyLuck(roll: () => number): Luck {
  return {
    price: pick([0.8, 0.9, 0.97, 1, 1, 1, 1, 1.04, 1.1, 1.2, 1.3, 1.5], roll),
    bugs: pick([0, 0, 1, 1, 2, 2, 3, 4, 4, 5, 6, 8, 11], roll),
    rounds: pick([0, 1, 1, 2, 2, 3], roll),
    shipsFault: roll() < 0.2,
    when: roll(),
    claims: roll() < 0.1 ? pick([0.7, 1.4], roll) : null,
  };
}

function onBox(design: PhoneDesign, seed: number, share: number): OnTheBox {
  const value = Math.round(kinds.fall.truth(design, seed) * share * 10) / 10;
  return {
    printed: [{ kind: 'fall', value, proof: 'guess' }],
    gain: 0.05,
    repeated: 'fall',
    doubted: share > 1 ? { kind: 'fall', week: 0, reply: null } : null,
  };
}

/** Puts a phone on sale in a company, after everything the company has sold before. */
export function comesOut(business: Business, design: PhoneDesign, luck: Luck): Business {
  const { opened, products, seed } = business;
  const day = Math.round((design.year - opened + luck.when * 0.99) * DAYS) + 1;
  const shop = shopsOn(design.year, { opened, day });
  const fair = fairFor(design, design.aim).price;
  const price = Math.round(fair * luck.price);
  const bugs = drawBugs(design, seed, luck.bugs);
  const fault = luck.shipsFault ? (factoryRisk(design).risks[0]?.id ?? null) : null;
  const parts = pointsOf(
    verdictOn({
      design,
      shop,
      group: design.aim,
      price,
      fair,
      bugs: bugs.length,
      rounds: luck.rounds,
      fault,
      fans: 0,
    }).parts,
  );
  const score = scoreOf(parts);
  const offered = { group: design.aim, price, fair, worth: fair, score, word: 0 };
  const demand = demandFor(REACH, offered);
  const units = Math.max(1000, demand);
  const near = { low: score - 0.5, middle: score, high: score + 0.5 };
  const product: Product = {
    design: design.id,
    ...shop,
    launched: day,
    group: design.aim,
    price,
    fair,
    unitCost: unitCostOf({ design }),
    parts,
    score,
    reliability: parts.reliability,
    word: 0,
    wear: 0,
    demand,
    rounds: luck.rounds,
    bugs,
    fault,
    asked: false,
    order: {
      day: day - 15,
      units,
      unitCost: unitCostOf({ design }),
      campaign: 'none',
      campaignCost: 0,
      reach: REACH,
      quiet: REACH,
      fans: 0,
      phones: { low: whole(demand * 0.8), middle: demand, high: whole(demand * 1.2) },
      score: near,
    },
    tally: newTally(units),
    made: units,
    coming: null,
    closed: null,
    cleared: 0,
    sums: {},
    ...(luck.claims && { claims: onBox(design, seed, luck.claims) }),
  };
  return { ...business, day, lastScore: score, products: [...products, product] };
}

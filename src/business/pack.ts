import type { Business, PaymentKind, Product } from './types';

/**
 * A company keeps every phone it ever sold, and its games lie in the browser many times over. A
 * phone whose sale is over never changes again, so it is written as a row of values without their
 * names, in less than half the room. `repair.ts` reads both ways and checks every value.
 */
const FORM = 1;

// prettier-ignore
export const KINDS: PaymentKind[] = [
  'opening', 'sales', 'clearance', 'production', 'reorder', 'tooling', 'test', 'market', 'campaign',
  'cure', 'fix', 'storage', 'returns', 'repairs', 'pay', 'interest', 'rig', 'sorry',
];

function rowOf(p: Product): unknown[] {
  const { parts, order, tally } = p;
  const { phones, score } = order;
  // prettier-ignore
  return [
    FORM, p.design, p.year, p.launched, p.group, p.price, p.fair, p.score, p.word, p.wear, p.demand,
    p.rounds, p.bugs.join(' '), p.fault, p.asked, p.made, p.closed, p.cleared,
    parts.fit, parts.value, parts.reliability, parts.design,
    order.day, order.units, order.unitCost, order.campaign, order.campaignCost, order.reach,
    order.quiet, order.fans, phones.low, phones.middle, phones.high, score.low, score.middle, score.high,
    tally.weeks.join(' '), tally.missed, tally.returned, tally.repaired, tally.fans,
    KINDS.map((kind) => p.sums[kind] ?? 0).join(' '), p.day,
    p.came?.map((r) => `${r.units} ${r.arrives}`).join(' '), p.claims, p.mistrust, p.hurt,
    p.worth, p.pace?.join(' '),
  ];
}

/** The product as it was, from a row or from its long form. Nothing in it has been checked yet. */
export function unpacked(saved: unknown): unknown {
  if (!Array.isArray(saved) || saved[0] !== FORM) return saved;
  // prettier-ignore
  const [
    , design, year, launched, group, price, fair, score, word, wear, demand,
    rounds, bugs, fault, asked, made, closed, cleared,
    fit, value, reliability, looks,
    day, units, unitCost, campaign, campaignCost, reach,
    quiet, fans, low, middle, high, worst, likely, best,
    weeks, missed, returned, repaired, won,
    sums, shopDay, came, claims, mistrust, hurt, worth, pace,
  ] = saved as unknown[];
  const numbers = (text: unknown) =>
    typeof text === 'string' && text ? text.split(' ').map(Number) : [];
  // prettier-ignore
  return {
    design, year, day: shopDay, launched, group, price, fair, unitCost, score, word, wear, demand, rounds,
    fault, asked, made, closed, cleared, coming: null, came: pairs(numbers(came)), reliability,
    claims, mistrust, hurt, worth, pace: numbers(pace),
    bugs: typeof bugs === 'string' && bugs ? bugs.split(' ') : [],
    parts: { fit, value, reliability, design: looks },
    order: {
      day, units, unitCost, campaign, campaignCost, reach, quiet, fans,
      phones: { low, middle, high },
      score: { low: worst, middle: likely, high: best },
    },
    tally: { weeks: numbers(weeks), stock: 0, missed, returned, repaired, fans: won },
    sums: Object.fromEntries(
      numbers(sums)
        .map((amount, i) => [KINDS[i], amount] as const)
        .filter(([, amount]) => amount),
    ),
  };
}

/** Second orders out of a row of numbers: so many phones on that day, and so on. */
const pairs = (row: number[]) =>
  row.flatMap((units, i) => (i % 2 ? [] : [{ units, arrives: row[i + 1] }]));

/** The company as it is written down. */
export const packed = (business: Business) => ({
  ...business,
  products: business.products.map((p) => (p.closed === null ? p : rowOf(p))),
});

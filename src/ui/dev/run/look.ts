import {
  aheadOf,
  bugsIn,
  type Business,
  dateOn,
  dateText,
  faultName,
  jobOf,
  type Product,
  progressOf,
  type Range,
  today,
  type Waiting,
  waitingFor,
} from '../../../business';
import type { PhoneDesign } from '../../../design/types';
import type { World } from '../../../state/dev';
import type { GameState } from '../../../state/types';
import { exact } from '../../kit';
import { STOP_NAMES } from './days';
import { onTo } from './stops';

/** Something with a title and what there is to say about it, for a list and for a report. */
export interface Facts {
  title: string;
  lines: [name: string, value: string][];
}
const count = (n: number) => n.toLocaleString('en-GB');
const range = ({ low, middle, high }: Range) =>
  `${count(low)} to ${count(high)}, middle ${count(middle)}`;
const listed = (ids: readonly string[], design: PhoneDesign) =>
  bugsIn(ids, design)
    .map((bug) => bug.name)
    .join(', ') || 'none';

function waitsFor(waiting: Waiting | null): string {
  if (!waiting) return 'nothing';
  if (waiting.for === 'answer') return STOP_NAMES[waiting.stop];
  return waiting.for === 'eyes' ? `a page to be seen: ${waiting.showing.kind}` : 'money';
}

const companyFacts = (business: Business): Facts => ({
  title: 'Company',
  lines: [
    ['Date', `${dateText(today(business))}, day ${count(business.day)}`],
    ['Seed', `${business.seed}`],
    ['Cash', exact(business.money.cash)],
    ['Fans', count(business.fans)],
    ['Last score', `${business.lastScore ?? 'none'}`],
    ['Mistrust', `${business.mistrust?.weight ?? 'none'}`],
    ['Clock waits for', waitsFor(waitingFor(business))],
  ],
});

/** What a phone in the shops really is, beside what was forecast. */
function saleLines(product: Product, design: PhoneDesign): Facts['lines'] {
  const { score, word, parts, order, tally } = product;
  const end = aheadOf(product);
  return [
    ['True score', `${score}. Its buyers rate it ${word} beside that`],
    [
      'Its parts',
      `Fit ${parts.fit}, Value ${parts.value}, Reliability ${parts.reliability}, Design ${parts.design}`,
    ],
    ['Score forecast', range(order.score)],
    ['Price', `$${product.price}, fair is $${product.fair}, for ${product.group}`],
    ['Bugs in it', `${product.bugs.length}: ${listed(product.bugs, design)}`],
    ['Fault in it', product.fault ? faultName(product.fault) : 'none'],
    ['Real demand', `${count(product.demand)} in sixteen weeks`],
    ['Demand forecast', range(order.phones)],
    ['Ordered', `${count(order.units)}, campaign ${order.campaign}`],
    ['Weeks so far', tally.weeks.map(count).join(', ') || 'none'],
    ['Will have sold', `${count(end.sold)}, profit ${exact(end.profit)}`],
  ];
}

function benchFacts(world: World): Facts[] {
  const job = jobOf(world.business, world.designs);
  if (!job) return [];
  const { project, design } = job;
  const { bugs, fault, stops } = project;
  const { next, days } = progressOf(job);
  const on = (day: number) => dateText(dateOn(world.business.opened, day));
  const found = fault?.id ? faultName(fault.id) : 'no fault';
  const bench: Facts = {
    title: `On the bench: ${design.name}`,
    lines: [
      ['Drawn for', `${design.year}`],
      ['Next', `${next}, ${days ? `in ${days} days` : 'now'}`],
      ['Launch', `${on(stops.launch)}, planned for ${on(project.promised)}`],
      ['Rounds in the lab', `${project.rounds}${project.rushed ? ', then rushed' : ''}`],
      ['Open bugs', listed(bugs.open, design)],
      ['Hidden bugs', `${bugs.hidden.length}: ${listed(bugs.hidden, design)}`],
      ['The lab says', `${range(bugs.guess)}`],
      ['Factory', fault ? `${found}, ${fault.answer}` : 'not there yet'],
    ],
  };
  const { business } = onTo({ world, id: design.id }, 'launch').world;
  const launched = business.products.find((p) => p.design === design.id);
  if (!launched) return [bench];
  const title = 'If every question from here gets the plainest answer';
  return [bench, { title, lines: saleLines(launched, design) }];
}

/** Every phone in the shops, the newest first. */
const shopFacts = ({ business, designs }: World): Facts[] =>
  business.products
    .filter((p) => p.closed === null)
    .toReversed()
    .flatMap((product) => {
      const design = designs.find((d) => d.id === product.design);
      if (!design) return [];
      return [{ title: `In the shops: ${design.name}`, lines: saleLines(product, design) }];
    });

type Kept = Pick<GameState, 'slot' | 'slots' | 'saveFailed' | 'cloud' | 'designs' | 'diary'>;
function saveFacts({ slot, slots, saveFailed, cloud, designs, diary }: Kept): Facts {
  const info = slots.find((s) => s.slot === slot);
  return {
    title: 'Save',
    lines: [
      ['Place', `${slot} of ${slots.length}`],
      ['State', saveFailed ? 'nothing is being stored' : 'stored'],
      ['Last written', info ? new Date(info.lastPlayed).toLocaleString('en-GB') : 'never'],
      ['Copies', `${info?.copies.length ?? 0}`],
      ['Private store', cloud],
      ['Holds', `${designs.length} phones, ${diary.length} lines of diary`],
    ],
  };
}

/** Everything the game knows of a company and does not tell. */
export const lookInside = (state: Kept & { business: Business }): Facts[] => [
  companyFacts(state.business),
  ...benchFacts(state),
  ...shopFacts(state),
  saveFacts(state),
];

export const asText = (facts: readonly Facts[]) =>
  facts
    .flatMap(({ title, lines }) => [title, ...lines.map(([name, value]) => `  ${name}: ${value}`)])
    .join('\n');

import {
  type Arrival,
  type Business,
  dateOn,
  headlineOf,
  type Hurt,
  isConcept,
  progressOf,
  productOf,
  pulseOf,
  type Reply,
  shortDate,
  soldBy,
  type Standing,
  standingOf,
  type StopId,
  waitsFor,
} from '../../../business';
import type { PhoneDesign } from '../../../design/types';
import { STOPS } from './coming';
import type { Next } from './next';

const count = (n: number) => n.toLocaleString('en-GB');
export const inDays = (n: number) => (n <= 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`);

/** What has come and waits for an answer, about the phone it is for. */
export const HERE: Record<StopId | 'launch', string> = {
  prototype: 'The prototype is here',
  lab: 'The lab sheet is here',
  sample: 'The sample is here',
  price: 'It has no price yet',
  plan: 'None are ordered yet',
  launch: 'It is out',
};

/** What a phone is shown as. One of a later year is a concept, also while it is still being drawn. */
export function shownAs(design: PhoneDesign, business: Business | undefined): Standing {
  const standing = standingOf(design, business);
  return standing === 'draft' && business && isConcept(design, business) ? 'concept' : standing;
}

/** What a phone is to the company, in a word or two for the small tag under the shelf. */
export function stateOf(design: PhoneDesign, business: Business): string {
  switch (shownAs(design, business)) {
    case 'older':
      return `signed ${design.year}`;
    case 'concept':
      return `concept ${design.year}`;
    case 'developing':
      return 'in development';
    case 'selling':
      return 'on sale';
    default:
      return standingOf(design, business);
  }
}

/** The same for the large tag on the bench, with what matters about it now. */
export function storyOf(design: PhoneDesign, business: Business): string {
  const { day, opened, project } = business;
  const product = productOf(business, design.id);
  switch (shownAs(design, business)) {
    case 'draft':
      return `${design.year}, draft`;
    case 'signed':
      return `${design.year}, signed`;
    case 'older':
      return `signed in ${design.year}`;
    case 'concept':
      return waitText(waitsFor(design, business)) || `a concept of ${design.year}`;
    case 'ready':
      return 'everything in it is on sale now';
    case 'developing': {
      const { stops } = project!;
      return `out on ${shortDate(dateOn(opened, stops.launch))}`;
    }
    case 'selling': {
      const { week, weeks } = pulseOf(product!, day);
      // The week that is running, as the page of the phone counts them.
      return week ? `on sale, week ${Math.min(weeks, week + 1)} of ${weeks}` : 'just out';
    }
    case 'sold':
      return `${count(soldBy(product!.tally))} sold`;
  }
}

/** "waits for its “8 MP lens” and 3 more". */
export function waitText([last, ...others]: string[]): string {
  if (!last) return '';
  return `waits for “${last}”${others.length ? ` and ${others.length} more` : ''}`;
}

/** What the maker has said about its box, and how that went down. */
export const doubtText = (reply: Reply, { keep }: Hurt) =>
  reply === 'own'
    ? 'You owned up'
    : reply === 'silent'
      ? 'You said nothing'
      : keep < 1
        ? 'Its box was proved wrong'
        : 'Its box was proved right';
/** "322 back, 349 fans lost". */
export function outcomeText({ back, fans }: Hurt): string {
  const people = `${count(Math.abs(fans))} ${Math.abs(fans) === 1 ? 'fan' : 'fans'}`;
  if (fans < 0) return `${people} won by it`;
  return `${count(back)} back, ${people} lost`;
}

/** Something new in the shops, and what it is: "Lagoon, wallpaper". */
export function newsText({ name, label, place, rival }: Arrival): string {
  if (rival) return `${name}, a rival’s phone`;
  const what = label.toLowerCase();
  const part = place?.at === 'box' && !what.includes('box');
  return `${name}, ${part ? 'box ' : ''}${what}`;
}

/** Two lines for the large button: a small one that says why, and what a tap does. */
export interface Words {
  small: string;
  large: string;
}
export function wordsFor(next: Next, business: Business): Words {
  switch (next.do) {
    case 'goBack':
      return { small: 'The bank gives no more', large: 'Undo the last order' };
    case 'companies':
      return { small: 'The bank gives no more', large: 'Copies and companies' };
    case 'look':
      return lookWords(next.showing, next.name);
    case 'answer':
      return ANSWERS[next.stop];
    case 'run':
    case 'watch': {
      const { next: stop, days: left } = progressOf({ business, project: business.project! });
      const when = `${STOPS[stop].name} ${inDays(left)}`;
      return next.do === 'run'
        ? { small: when, large: 'Let the days pass' }
        : { small: next.design.name, large: when };
    }
    case 'restock':
      return { small: `${next.design.name} is sold out`, large: 'Order more' };
    case 'carryOn':
      return {
        small: isConcept(next.design, business) ? 'Carry on with the concept' : 'Carry on with',
        large: next.design.name,
      };
    case 'develop':
      return { small: `${next.design.name} is signed`, large: 'Start development' };
    case 'bringUp':
      return { small: `Drawn for ${next.design.year}`, large: `Bring it to today` };
    case 'draw':
      return next.first
        ? { small: 'Start with', large: 'Your first phone' }
        : { small: 'Start on', large: 'A new phone' };
  }
}

const ANSWERS: Record<StopId, Words> = {
  prototype: { small: 'The first one works', large: 'See the prototype' },
  lab: { small: 'The test lab has rung', large: 'Read the lab sheet' },
  sample: { small: 'A parcel from the factory', large: 'Open the sample' },
  price: { small: 'The shops are asking', large: 'Set the price' },
  plan: { small: 'The line is free', large: 'Order the phones' },
};

function lookWords(showing: Business['showing'][number], name: string): Words {
  switch (showing.kind) {
    case 'launch':
      return { small: 'Launch day', large: `${name} is out` };
    case 'closed':
      return { small: 'The last week is over', large: `How ${name} did` };
    case 'claim':
      return { small: `Somebody doubts the box of ${name}`, large: 'Hear them out' };
    case 'year':
      return { small: `1 January ${showing.year}`, large: 'Read the paper' };
    case 'first':
      return {
        small: 'In the paper today',
        large: headlineOf(showing.part)?.title ?? 'A real first',
      };
  }
}

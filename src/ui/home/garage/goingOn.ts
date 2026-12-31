import {
  type Business,
  type Card,
  cardsSoFar,
  dateOn,
  heardOf,
  onSale,
  owed,
  type Period,
  type Progress,
  progressOf,
  type Pulse,
  pulseOf,
  shelvesToday,
  standingOf,
  today,
  totalOf,
} from '../../../business';
import type { Cents, Hurt, Product, Reply } from '../../../business';
import type { Day } from '../../../design/days';
import type { PhoneDesign } from '../../../design/types';
import { partsIn } from '../../../design/worked';

/** A card of the list on the wall. All of them are worked out from the company, so none is ever lost. */
export type Going =
  | { kind: 'bank'; owed: Cents }
  | { kind: 'job'; design: PhoneDesign; progress: Progress; waits: boolean }
  | { kind: 'sale'; design: PhoneDesign; product: Product; pulse: Pulse }
  | { kind: 'ready'; design: PhoneDesign }
  /** What the answer to a doubt about its box has led to. */
  | { kind: 'doubt'; design: PhoneDesign; reply: Reply; hurt: Hurt }
  /** What a month came to, without the money the company began with. */
  | { kind: 'month'; period: Period; change: Cents }
  | { kind: 'news'; card: Card }
  /** A rival is about to bring something out, and everybody has heard. What it is nobody knows. */
  | { kind: 'rival'; maker: string; day: number };

/** Days that the outcome of a doubt hangs there. */
const TALKED_OF = 14;
/** Days that a statement and news hang on the wall. */
const HANGS = 10;

/** What is going on, the most pressing first. */
export function goingOn(business: Business, designs: readonly PhoneDesign[]): Going[] {
  const { project, day } = business;
  const job = project && designs.find((d) => d.id === project.design);
  const debt = owed(business);
  const month = lastMonth(business);
  const news = freshNews(business);
  const [next] = heardOf(business);
  return [
    ...(job && project
      ? [
          {
            kind: 'job' as const,
            design: job,
            progress: progressOf({ business, project }),
            waits: project.waits !== null,
          },
        ]
      : []),
    ...onSale(business, designs).map(({ product, design }) => ({
      kind: 'sale' as const,
      design,
      product,
      pulse: pulseOf(product, day),
    })),
    ...business.products.flatMap(({ design: id, launched, claims, hurt }) => {
      const doubted = claims?.doubted;
      const design = designs.find((d) => d.id === id);
      if (!design || !hurt || !doubted?.reply) return [];
      const recent = day - (launched + 7 * doubted.week) < TALKED_OF;
      return recent ? [{ kind: 'doubt' as const, design, reply: doubted.reply, hurt }] : [];
    }),
    ...designs
      .filter((d) => isLit(d, business))
      .map((design) => ({ kind: 'ready' as const, design })),
    ...(debt ? [{ kind: 'bank' as const, owed: debt }] : []),
    ...(next ? [{ kind: 'rival' as const, maker: next.rival.company.name, day: next.day }] : []),
    ...(month
      ? [
          {
            kind: 'month' as const,
            period: month,
            change: totalOf(month.sums) - (month.sums.opening ?? 0),
          },
        ]
      : []),
    ...(news ? [{ kind: 'news' as const, card: news }] : []),
  ];
}

/** The month that has just been paid for, from its last day on. */
function lastMonth({ opened, day, money }: Business): Period | undefined {
  const tomorrow = dateOn(opened, day + 1);
  const ended = tomorrow.day === 1 ? dateOn(opened, day) : dateOn(opened, day + 1 - tomorrow.day);
  if (tomorrow.day > HANGS) return undefined;
  return money.periods.find((p) => p.year === ended.year && p.month === ended.month);
}

const daysSince = (year: number, on: Day, now: Business) =>
  (Date.parse(iso(today(now))) - Date.parse(`${year}-${on}`)) / 86_400_000;
const iso = ({ year, month, day }: ReturnType<typeof today>) =>
  `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

function freshNews(business: Business): Card | undefined {
  const [latest] = cardsSoFar(shelvesToday(business));
  return latest && daysSince(latest.year, latest.on, business) < HANGS ? latest : undefined;
}

/** A phone that waited on its shelf and can be built since a few days ago. The lamp over it is on. */
export function isLit(design: PhoneDesign, business: Business): boolean {
  const standing = standingOf(design, business);
  if (standing === 'ready') return true;
  const [last] = partsIn(design);
  if (standing !== 'signed' || !last?.part.on || design.day) return false;
  return daysSince(last.part.year, last.part.on, business) < HANGS;
}

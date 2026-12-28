import { type CampaignId, faultName, type Job, type StopId } from '../../../business';
import { buyerBy } from '../../../design/buyers';
import type { DiaryEntry } from '../../../state/store';

const CAMPAIGNS: Record<CampaignId, string> = {
  none: 'no campaign',
  small: 'a small campaign',
  medium: 'a medium campaign',
  large: 'a large campaign',
};
const count = (n: number) => n.toLocaleString('en-GB');
const many = (n: number, one: string) => `${count(n)} ${one}${n === 1 ? '' : 's'}`;

/** What was decided at each stop so far, in a few words. */
export function answersOf(
  { project, design }: Job,
  diary: readonly DiaryEntry[],
): Partial<Record<StopId | 'launch', string>> {
  const { bugs, order, price, rounds, rushed } = project;
  const group = buyerBy(price?.group ?? design.aim).name.toLowerCase();
  const left = bugs.open.length
    ? `${many(bugs.open.length, 'bug')} still open`
    : `${many(bugs.mended, 'bug')} mended`;
  return {
    prototype: prototypeAnswer(design.id, diary),
    lab: `${many(rounds, 'round')}${rushed ? ', then in a hurry' : ''}, ${left}`,
    sample: sampleAnswer(project.fault),
    price: `${price ? `$${count(price.dollars)}` : 'The fair price'}, for ${group}`,
    plan: order ? `${count(order.units)} phones and ${CAMPAIGNS[order.campaign]}` : '',
  };
}

/** Which way out was taken stands in the diary alone: the phone itself has changed since. */
function prototypeAnswer(id: string, diary: readonly DiaryEntry[]): string {
  const [, way] = diary.find((e) => e.key === `prototype:${id}`)?.text.split(': ') ?? [];
  return way ? way[0]!.toUpperCase() + way.slice(1) : 'It works as it was drawn';
}

function sampleAnswer(fault: Job['project']['fault']): string {
  if (!fault || fault.answer === 'open') return '';
  if (fault.answer === 'clean') return 'The first phones came out well';
  const name = faultName(fault.id);
  return {
    fixed: `The line was set up again, against ${name}`,
    shipped: `Goes out with ${name}`,
    changed: `The design was changed, because of ${name}`,
  }[fault.answer];
}

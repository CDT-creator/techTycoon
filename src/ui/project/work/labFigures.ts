import type { Job, LabChoice, Range } from '../../../business';
import { signed } from '../../kit';
import { cashFigure, type Figure, launchFigure } from '../figures';
import { span } from './labWords';
import { scoreText } from './ScoreBand';

const count = (n: number) => Math.round(n).toLocaleString('en-GB');
/** "10.6 to 14.9k": a range of thousands that fits beside the phone. */
export const thousands = ({ low, high }: Range) =>
  high < 10_000
    ? `${(low / 1000).toFixed(1)} to ${(high / 1000).toFixed(1)}k`
    : `${Math.round(low / 1000)} to ${Math.round(high / 1000)}k`;

/** What an answer to "when is it ready?" comes to, beside what the plan comes to. */
export function labFigures(job: Job, plan: LabChoice, shown: LabChoice): Figure[] {
  const by = (part: 'score' | 'phones' | 'bugs') => shown[part].middle - plan[part].middle;
  const { score, phones, unsure } = shown;
  const points = by('score');
  const more = by('phones');
  return [
    cashFigure(job, shown.money),
    launchFigure(job, shown.days),
    {
      id: 'bugs',
      picture: 'bug',
      text: span(shown.bugs),
      label: 'bugs left in it',
      ...(by('bugs') && { change: signed(by('bugs')), tone: by('bugs') > 0 ? 'bad' : 'good' }),
      story: () => ({
        picture: 'bug',
        figure: span(shown.bugs),
        about: 'bugs on launch day',
        says: 'Each one takes a little off for Reliability. Reviewers write about the ones they meet, and buyers send phones back for them.',
      }),
    },
    {
      id: 'score',
      picture: 'star',
      text: scoreText(score),
      label: 'in the reviews',
      ...(Math.abs(points) >= 0.05 && {
        change: signed(points, (n) => n.toFixed(1)),
        tone: points > 0 ? 'good' : 'bad',
      }),
      story: () => ({
        picture: 'star',
        figure: scoreText(score),
        about: 'the reviewers’ score',
        says: 'At a fair price, for the people it is drawn for. Nobody can say it to the point yet, for two reasons.',
        heading: 'What makes it wide, in points',
        lines: [
          { label: 'Bugs nobody has found', amount: unsure.bugs, text: unsure.bugs.toFixed(1) },
          { label: 'What buyers will say', amount: unsure.buyers, text: unsure.buyers.toFixed(1) },
        ],
      }),
    },
    {
      id: 'phones',
      picture: 'forecast',
      text: thousands(phones),
      label: 'phones wanted',
      ...(Math.abs(more) >= 50 && {
        change: signed(Math.round(more / 10) * 10, count),
        tone: more > 0 ? 'good' : 'bad',
      }),
      story: () => ({
        picture: 'forecast',
        figure: `${count(phones.low)} to ${count(phones.high)}`,
        about: 'phones wanted',
        says: 'What buyers would take at a fair price, with a middling campaign. Every day later costs a little of the room in the shops, and every day sooner wins some.',
      }),
    },
  ];
}

import {
  answerSample,
  type Job,
  jobOf,
  LIKELY,
  outlookOf,
  type SampleAnswer,
} from '../../../business';
import type { unitsFor } from '../../design/units';
import { signed } from '../../kit';
import { cashFigure, type Figure, launchFigure, phoneFigures } from '../figures';
import { thousands } from './labFigures';
import { scoreText } from './ScoreBand';

/** Score and sales at the fair price, going by what is known today. */
function forecastOf(job: Job) {
  const outlook = outlookOf(job);
  const { price } = outlook.fair;
  return { score: outlook.score(price), phones: outlook.phones(price, LIKELY) };
}

/** What an answer to a fault comes to, by the same rules that will take it. */
export function sampleFigures(
  job: Job,
  answer: SampleAnswer | undefined,
  units: ReturnType<typeof unitsFor>,
): Figure[] {
  const decided = answer && answerSample(job, answer.id);
  const design = decided?.design ?? job.design;
  const then = decided ? jobOf(decided.business, [design]) : null;
  const [now, next] = [forecastOf(job), forecastOf(then ?? job)];
  const points = next.score.middle - now.score.middle;
  const more = next.phones.middle - now.phones.middle;
  const changed = answer?.id === 'change';
  return [
    cashFigure(job, answer?.money),
    launchFigure(job, answer?.days),
    {
      id: 'score',
      picture: 'star',
      text: scoreText(next.score),
      label: 'in the reviews',
      ...(Math.abs(points) >= 0.05 && {
        change: signed(points, (n) => n.toFixed(1)),
        tone: points > 0 ? 'good' : 'bad',
      }),
      story: () => ({
        picture: 'star',
        figure: scoreText(next.score),
        about: 'in the reviews',
        says: 'At a fair price, for the people it is drawn for. A fault that is shipped takes some off for Reliability, and a reviewer names it.',
      }),
    },
    {
      id: 'phones',
      picture: 'forecast',
      text: thousands(next.phones),
      label: 'phones wanted',
      ...(Math.abs(more) >= 50 && {
        change: signed(Math.round(more / 10) * 10, (n) => n.toLocaleString('en-GB')),
        tone: more > 0 ? 'good' : 'bad',
      }),
      story: () => ({
        picture: 'forecast',
        figure: thousands(next.phones),
        about: 'phones wanted',
        says: 'What buyers would take at a fair price, with a middling campaign. A better score brings more of them, and every day later loses some.',
      }),
    },
    ...phoneFigures(job.design, changed ? design : job.design, units, [
      'thickness',
      'hours',
      'cost',
    ]),
  ];
}

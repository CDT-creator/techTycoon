import { total } from '../maths';
import type { Facts } from '../measure';
import type { Score, ScoreId } from '../types';
import { say } from '../words';

const WEIGHTS: Record<ScoreId, number> = {
  speed: 0.16,
  screen: 0.17,
  camera: 0.17,
  battery: 0.16,
  build: 0.13,
  comfort: 0.11,
  extras: 0.1,
};
/** Best first: from 80, from 60, from 45 and below that. */
const VERDICT: Record<ScoreId, [string, string, string, string]> = {
  speed: ['It is very fast', 'It is quick enough', 'It is a little slow', 'It is slow'],
  screen: [
    'The screen is a pleasure to look at',
    'The screen is good',
    'The screen is ordinary',
    'The screen lets it down',
  ],
  camera: [
    'The camera is a reason to buy it',
    'The camera is good',
    'The camera is ordinary',
    'The camera is a weak spot',
  ],
  battery: [
    'The battery lasts two days and more',
    'The battery is good for a full day',
    'The battery just gets through the day',
    'The battery will not last the day',
  ],
  build: [
    'It is beautifully made',
    'It is well made',
    'It is made to an ordinary standard',
    'It feels cheaply made',
  ],
  comfort: [
    'It is lovely to hold',
    'It is comfortable to hold',
    'It is a little awkward to hold',
    'It is awkward to hold',
  ],
  extras: [
    'It is full of useful extras',
    'It has the extras people use',
    'It is short on extras',
    'It leaves out things people use',
  ],
};
/** The score of a phone nobody complains about. */
const FAIR = 60;

/** The words for a score. For the battery the day itself decides, so nothing can promise more. */
function verdictOn(id: ScoreId, points: number, days: number): string {
  const [great, good, plain, poor] = VERDICT[id];
  return id === 'battery'
    ? say(days, [2, great], [1.15, good], [1, plain], [0, poor])
    : say(points, [80, great], [FAIR, good], [45, plain], [0, poor]);
}

export function overallOf(scores: Record<ScoreId, Score>, { year, days }: Facts): Score {
  const ids = Object.keys(WEIGHTS) as ScoreId[];
  const value = Math.round(total(ids.map((id) => scores[id].value * WEIGHTS[id])));
  const notable = ids
    .map((id) => ({ id, effect: Math.round((scores[id].value - FAIR) * WEIGHTS[id]) }))
    .sort((p, q) => Math.abs(q.effect) - Math.abs(p.effect))
    .filter((p, i) => i < 2 || (i < 6 && p.effect !== 0));
  const base = value - total(notable.map((p) => p.effect));
  const reasons = notable.map(({ id, effect }) => {
    const { value: points } = scores[id];
    return { text: `${verdictOn(id, points, days)}: ${points} for ${id}.`, effect };
  });
  reasons.push({ text: `Where a fair phone of ${year} starts.`, effect: base });
  return { value, reasons: reasons.sort((p, q) => q.effect - p.effect) };
}
